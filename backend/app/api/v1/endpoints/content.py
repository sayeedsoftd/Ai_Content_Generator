import re
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, or_, and_

from app.core.database import get_db
from app.services.ai_service import ai_service
from app.services.prompt_templates import get_prompt_for_feature
from app.models.user import User
from app.models.content import GeneratedContent, FavoriteContent
from app.models.template import ContentTemplate
from app.models.system_setting import SystemSetting
from app.models.activity_log import ActivityLog
from app.services.activity_service import log_activity
from app.services.billing_service import check_tool_access_and_credits, log_credit_transaction
from app.schemas.content import (
    ContentGenerateRequest,
    ContentSaveRequest,
    ContentResponse,
    ContentUpdate,
    DashboardStatsResponse,
    FavoriteResponse,
    SEOAuditResponse
)
from app.schemas.common import PaginatedResponse
from app.api.deps import get_current_user

router = APIRouter()


def construct_specialized_prompt(req: ContentGenerateRequest) -> tuple[str, str]:
    """
    Constructs high-precision prompt and title for each of the AI Generation Tools.
    Supports English and Bangla (বাংলা).
    Returns (prompt_text, derived_title).
    """
    prompt_text, _, derived_title = get_prompt_for_feature(
        feature_slug=req.content_type,
        payload=req.model_dump(),
        language=req.language or "English"
    )
    return prompt_text, derived_title


@router.get("/health", tags=["AI Engine"])
def get_ai_service_health():
    """Returns AI service health, active Gemini model, and configuration status."""
    return {
        "status": "healthy" if ai_service.is_configured else "unconfigured",
        "details": ai_service.check_health()
    }


# =========================================================================
# USAGE STATISTICS
# =========================================================================

@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Calculates comprehensive usage statistics strictly for the authenticated user:
    - Total generated content
    - Total words generated
    - Total favorite content count
    - Detailed tool usage breakdown (count, words, and percentage share)
    - 7-day recent activity timeline
    """
    user_id = current_user.id

    # 1. Total generated items for this user
    total_generated = db.query(func.count(GeneratedContent.id))\
                        .filter(GeneratedContent.user_id == user_id)\
                        .scalar() or 0

    # 2. Total words generated for this user
    total_words = db.query(func.coalesce(func.sum(GeneratedContent.word_count), 0))\
                    .filter(GeneratedContent.user_id == user_id)\
                    .scalar() or 0

    # 3. Total favorites count for this user
    total_favorites = db.query(func.count(FavoriteContent.id))\
                        .filter(FavoriteContent.user_id == user_id)\
                        .scalar() or 0

    # 4. Tool usage statistics with count, word count, and percentage share
    tool_counts = db.query(
        GeneratedContent.tool_type,
        func.count(GeneratedContent.id).label("count"),
        func.coalesce(func.sum(GeneratedContent.word_count), 0).label("words")
    ).filter(GeneratedContent.user_id == user_id)\
     .group_by(GeneratedContent.tool_type)\
     .order_by(desc("count"))\
     .all()

    type_distribution = []
    for t in tool_counts:
        pct = round((t[1] / total_generated * 100), 1) if total_generated > 0 else 0.0
        type_distribution.append({
            "type": t[0],
            "tool_type": t[0],
            "count": t[1],
            "words": t[2],
            "percentage": pct
        })

    # 5. Recent Activity: 7-day timeline of generations
    now = datetime.now(timezone.utc)
    recent_activity = []
    for i in range(6, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        day_count = db.query(func.count(GeneratedContent.id))\
                      .filter(GeneratedContent.user_id == user_id,
                              GeneratedContent.created_at >= day_start,
                              GeneratedContent.created_at < day_end)\
                      .scalar() or 0
        recent_activity.append({
            "date": day_start.strftime("%b %d"),
            "generations": day_count
        })

    return DashboardStatsResponse(
        total_generated=total_generated,
        total_words=total_words,
        total_favorites=total_favorites,
        credits_remaining=999999 if current_user.role == "admin" else current_user.credits,
        credits_used=total_generated,
        type_distribution=type_distribution,
        recent_activity=recent_activity
    )


# =========================================================================
# GENERATE CONTENT (Transient — NOT automatically persisted to MySQL)
# =========================================================================

@router.post("/generate", response_model=ContentResponse, status_code=status.HTTP_200_OK)
async def generate_content_endpoint(
    req: ContentGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Generate AI content via Gemini AI without automatically saving to MySQL.
    Generated output is returned to the frontend temporary state; user must click
    'Save Content' to persist it to their MySQL Content History.
    """
    # 0. Check Feature Access, Subscription Status, and Credit Cost
    allowed, auth_reason, required_cost = check_tool_access_and_credits(db, current_user, req.content_type)
    if not allowed:
        if "Insufficient credits" in auth_reason:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=auth_reason
            )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=auth_reason
        )

    # 1. Maintenance mode check (Admin bypasses maintenance mode)
    maint_setting = db.query(SystemSetting).filter(SystemSetting.key == "maintenance_mode").first()
    if maint_setting and maint_setting.value.lower() == "true" and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The platform is currently in maintenance mode. Please try again shortly."
        )

    # 2. Daily usage limits check (Admin bypasses daily and rate limits)
    if current_user.role != "admin":
        daily_setting = db.query(SystemSetting).filter(SystemSetting.key == "max_daily_requests").first()
        if daily_setting and daily_setting.value.isdigit():
            max_daily = int(daily_setting.value)
            today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
            today_count = db.query(func.count(ActivityLog.id))\
                            .filter(ActivityLog.user_id == current_user.id,
                                    ActivityLog.action == "CONTENT_GENERATE",
                                    ActivityLog.created_at >= today_start)\
                            .scalar() or 0
            if today_count >= max_daily:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Daily generation limit of {max_daily} reached. Please return tomorrow."
                )

    # 3. Format prompt & system instruction
    prompt_text, system_instruction, derived_title = get_prompt_for_feature(
        feature_slug=req.content_type,
        payload=req.model_dump(),
        language=req.language or "English"
    )
    final_title = req.title or derived_title

    # 4. Call Gemini AI Service (Credits are NOT deducted if this call fails or throws!)
    ai_result = await ai_service.generate(
        prompt=prompt_text,
        system_instruction=system_instruction,
        language=req.language or "English"
    )

    # 5. Deduct credit strictly on successful generation for standard users
    # Admin credit balance NEVER decreases (unlimited AI credits).
    if current_user.role != "admin":
        current_user.credits = max(0, current_user.credits - required_cost)
        log_credit_transaction(
            db=db,
            user_id=current_user.id,
            amount=-required_cost,
            transaction_type="generation",
            description=f"Generated {req.content_type} ({required_cost} credit{'s' if required_cost > 1 else ''})",
            balance_after=current_user.credits
        )
        db.commit()

    log_activity(
        db=db,
        action="CONTENT_GENERATE",
        description=f"Generated {req.content_type} ({ai_result.word_count} words): '{final_title[:40]}'",
        user_id=current_user.id
    )

    # Return transient response (NOT saved in GeneratedContent table)
    now_utc = datetime.now(timezone.utc)
    return ContentResponse(
        id=0,
        user_id=current_user.id,
        tool_type=req.content_type,
        content_type=req.content_type,
        title=final_title[:255],
        input_data=prompt_text,
        prompt=prompt_text,
        generated_content=ai_result.content,
        generated_text=ai_result.content,
        language=req.language or "English",
        tone=req.tone or req.rewrite_style or req.target_tone,
        target_audience=req.target_audience,
        word_count=ai_result.word_count,
        is_favorite=False,
        is_saved=False,
        created_at=now_utc,
        updated_at=now_utc
    )


# =========================================================================
# EXPLICIT SAVE CONTENT TO MYSQL
# =========================================================================

@router.post("/save", response_model=ContentResponse, status_code=status.HTTP_201_CREATED)
def save_generated_content(
    req: ContentSaveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Explicitly saves generated AI content into MySQL for the logged-in user.
    Prevents duplicate saves for identical content.
    """
    clean_content = req.generated_content.strip()
    clean_title = req.title.strip()[:255] or "Untitled Content"
    if not clean_content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot save empty content."
        )

    # Prevent duplicate saves for this user
    existing = db.query(GeneratedContent).filter(
        GeneratedContent.user_id == current_user.id,
        GeneratedContent.tool_type == req.tool_type,
        GeneratedContent.title == clean_title,
        GeneratedContent.generated_content == clean_content
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This content has already been saved to your history."
        )

    word_count = len(clean_content.split())
    content_record = GeneratedContent(
        user_id=current_user.id,
        tool_type=req.tool_type,
        title=clean_title,
        input_data=req.input_data,
        generated_content=clean_content,
        language=req.language or "English",
        word_count=word_count,
        tone=req.tone,
        target_audience=req.target_audience,
        is_favorite=req.is_favorite
    )
    db.add(content_record)
    db.commit()
    db.refresh(content_record)

    # Sync FavoriteContent table if saved as favorite
    if req.is_favorite:
        fav = FavoriteContent(user_id=current_user.id, content_id=content_record.id)
        db.add(fav)
        db.commit()

    log_activity(
        db=db,
        action="CONTENT_SAVE",
        description=f"Saved {content_record.tool_type} ({content_record.word_count} words): '{content_record.title[:40]}'",
        user_id=current_user.id
    )

    res = ContentResponse.model_validate(content_record)
    res.is_saved = True
    return res


# =========================================================================
# CONTENT HISTORY (Search, Filter by Tool, Filter by Date, Pagination)
# =========================================================================

@router.get("/history", response_model=PaginatedResponse[ContentResponse])
def get_user_content_history(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search keyword in title or generated content"),
    tool_type: Optional[str] = Query(None, description="Filter by AI tool slug"),
    content_type: Optional[str] = Query(None, description="Alias for tool_type"),
    date_filter: Optional[str] = Query(None, description="today, last_7_days, last_30_days, this_month"),
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    favorite_only: Optional[bool] = Query(False, description="Filter favorites only"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Search, filter, and paginate user-specific content history.
    Ensures users can ONLY view their own records.
    """
    # 1. Base query strictly scoped to authenticated user
    query = db.query(GeneratedContent).filter(GeneratedContent.user_id == current_user.id)

    # 2. Search by title or generated content
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                GeneratedContent.title.ilike(term),
                GeneratedContent.generated_content.ilike(term)
            )
        )

    # 3. Filter by AI tool
    selected_tool = tool_type or content_type
    if selected_tool and selected_tool.strip():
        query = query.filter(GeneratedContent.tool_type == selected_tool.strip())

    # 4. Filter by Date
    now = datetime.now(timezone.utc)
    if date_filter == "today":
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        query = query.filter(GeneratedContent.created_at >= today_start)
    elif date_filter == "last_7_days":
        seven_days_ago = now - timedelta(days=7)
        query = query.filter(GeneratedContent.created_at >= seven_days_ago)
    elif date_filter == "last_30_days":
        thirty_days_ago = now - timedelta(days=30)
        query = query.filter(GeneratedContent.created_at >= thirty_days_ago)
    elif date_filter == "this_month":
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        query = query.filter(GeneratedContent.created_at >= month_start)

    # Custom date range
    if start_date:
        try:
            s_dt = datetime.fromisoformat(start_date).replace(tzinfo=timezone.utc)
            query = query.filter(GeneratedContent.created_at >= s_dt)
        except ValueError:
            pass
    if end_date:
        try:
            e_dt = datetime.fromisoformat(end_date).replace(tzinfo=timezone.utc) + timedelta(days=1)
            query = query.filter(GeneratedContent.created_at < e_dt)
        except ValueError:
            pass

    # 5. Filter by Favorite
    if favorite_only:
        query = query.filter(GeneratedContent.is_favorite == True)

    # 6. Pagination
    total = query.count()
    items = query.order_by(desc(GeneratedContent.created_at))\
                 .offset((page - 1) * page_size)\
                 .limit(page_size)\
                 .all()

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return PaginatedResponse(
        items=[ContentResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


# =========================================================================
# CONTENT ACTIONS (View, Edit, Delete, Favorite, Unfavorite, Download)
# =========================================================================

@router.get("/{content_id}", response_model=ContentResponse)
def get_content_by_id(
    content_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """View content detail. Only the owner can view."""
    item = db.query(GeneratedContent).filter(
        GeneratedContent.id == content_id,
        GeneratedContent.user_id == current_user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found or you do not have permission to access it."
        )

    return ContentResponse.model_validate(item)


@router.patch("/{content_id}", response_model=ContentResponse)
def update_content(
    content_id: int,
    update_data: ContentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Edit content title, body text, language, or toggle favorite.
    Strictly restricted to content owner.
    """
    item = db.query(GeneratedContent).filter(
        GeneratedContent.id == content_id,
        GeneratedContent.user_id == current_user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found or you do not have permission to edit it."
        )

    if update_data.title is not None:
        item.title = update_data.title.strip()
    
    # Accept either generated_content or generated_text
    new_text = update_data.generated_content or update_data.generated_text
    if new_text is not None:
        item.generated_content = new_text
        item.word_count = len(new_text.split())

    if update_data.language is not None:
        item.language = update_data.language

    # Handle favorite sync
    if update_data.is_favorite is not None:
        item.is_favorite = update_data.is_favorite
        if update_data.is_favorite:
            existing_fav = db.query(FavoriteContent).filter(
                FavoriteContent.user_id == current_user.id,
                FavoriteContent.content_id == content_id
            ).first()
            if not existing_fav:
                fav = FavoriteContent(user_id=current_user.id, content_id=content_id)
                db.add(fav)
        else:
            db.query(FavoriteContent).filter(
                FavoriteContent.user_id == current_user.id,
                FavoriteContent.content_id == content_id
            ).delete()

    item.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(item)
    return ContentResponse.model_validate(item)


@router.delete("/{content_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_content(
    content_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a piece of generated content and its favorite associations."""
    item = db.query(GeneratedContent).filter(
        GeneratedContent.id == content_id,
        GeneratedContent.user_id == current_user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found or you do not have permission to delete it."
        )

    # Favorite associations cascade delete
    db.delete(item)
    db.commit()
    return None


@router.post("/{content_id}/favorite", response_model=ContentResponse)
def favorite_content(
    content_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark a content item as Favorite in FavoriteContent table."""
    item = db.query(GeneratedContent).filter(
        GeneratedContent.id == content_id,
        GeneratedContent.user_id == current_user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found or access denied."
        )

    # Check if already favorited
    fav = db.query(FavoriteContent).filter(
        FavoriteContent.user_id == current_user.id,
        FavoriteContent.content_id == content_id
    ).first()

    if not fav:
        fav = FavoriteContent(user_id=current_user.id, content_id=content_id)
        db.add(fav)

    item.is_favorite = True
    db.commit()
    db.refresh(item)
    return ContentResponse.model_validate(item)


@router.delete("/{content_id}/favorite", response_model=ContentResponse)
def unfavorite_content(
    content_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove a content item from favorites."""
    item = db.query(GeneratedContent).filter(
        GeneratedContent.id == content_id,
        GeneratedContent.user_id == current_user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found or access denied."
        )

    db.query(FavoriteContent).filter(
        FavoriteContent.user_id == current_user.id,
        FavoriteContent.content_id == content_id
    ).delete()

    item.is_favorite = False
    db.commit()
    db.refresh(item)
    return ContentResponse.model_validate(item)


@router.get("/{content_id}/download")
def download_content(
    content_id: int,
    format: str = Query("md", pattern="^(md|txt)$", description="Format: md or txt"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Download the content file as Markdown (.md) or Plain Text (.txt)."""
    item = db.query(GeneratedContent).filter(
        GeneratedContent.id == content_id,
        GeneratedContent.user_id == current_user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found or access denied."
        )

    safe_title = re.sub(r'[^a-zA-Z0-9_\- ]+', '', item.title).strip().replace(" ", "_") or f"content_{item.id}"
    filename = f"{safe_title}.{format}"
    media_type = "text/markdown; charset=utf-8" if format == "md" else "text/plain; charset=utf-8"

    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"'
    }
    return Response(content=item.generated_content, media_type=media_type, headers=headers)


@router.post("/{content_id}/seo-audit", response_model=SEOAuditResponse)
def audit_content_seo(
    content_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Computes a comprehensive SEO Audit for a specific generated content item:
    - Score (0-100)
    - Keyword density
    - Title suggestions
    - Meta description suggestions
    - Readability score & recommendations
    """
    item = db.query(GeneratedContent).filter(
        GeneratedContent.id == content_id,
        GeneratedContent.user_id == current_user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found or access denied."
        )

    # Word count and character count
    text = item.generated_content or ""
    words = [w.lower() for w in re.findall(r'\b\w+\b', text) if len(w) > 2]
    total_words = len(words)
    total_chars = len(text)

    # Stopwords filter
    stopwords = {"the", "and", "a", "an", "in", "to", "of", "for", "with", "on", "at", "by", "from", "is", "are", "was", "were", "this", "that", "it"}
    filtered_words = [w for w in words if w not in stopwords]

    # Keyword frequencies
    freq: Dict[str, int] = {}
    for w in filtered_words:
        freq[w] = freq.get(w, 0) + 1

    sorted_kws = sorted(freq.items(), key=lambda x: x[1], reverse=True)[:8]
    keyword_density = []
    for kw, cnt in sorted_kws:
        density = round((cnt / total_words) * 100, 1) if total_words > 0 else 0.0
        status_str = "optimal" if 0.8 <= density <= 2.8 else ("high" if density > 2.8 else "low")
        keyword_density.append({
            "keyword": kw,
            "count": cnt,
            "density": density,
            "status": status_str
        })

    # Readability computation
    sentences = re.split(r'[.!?\n]+', text)
    sentences = [s.strip() for s in sentences if s.strip()]
    sentence_count = max(1, len(sentences))
    avg_sentence_len = round(total_words / sentence_count, 1)

    readability_score = 75
    if avg_sentence_len > 22:
        readability_score -= 15
    elif 12 <= avg_sentence_len <= 18:
        readability_score += 15

    readability_score = min(100, max(20, readability_score))
    readability_grade = "Very Easy" if readability_score >= 80 else ("Standard" if readability_score >= 60 else "Complex")

    # Score calculation
    overall_score = 30
    recommendations = []

    if total_words >= 800:
        overall_score += 30
    elif total_words >= 400:
        overall_score += 20
    else:
        recommendations.append({"priority": "high", "text": "Expand length to 600+ words to rank more authoritatively."})

    has_h1 = bool(re.search(r'^#\s+', text, re.MULTILINE))
    has_h2 = bool(re.search(r'^##\s+', text, re.MULTILINE))
    if has_h1 and has_h2:
        overall_score += 20
    elif has_h2:
        overall_score += 12
        recommendations.append({"priority": "medium", "text": "Add an H1 heading at the beginning of the article."})
    else:
        recommendations.append({"priority": "high", "text": "Organize copy with H2 subheadings for search engine snippets."})

    if keyword_density and keyword_density[0]["status"] == "optimal":
        overall_score += 20
    else:
        recommendations.append({"priority": "medium", "text": "Ensure your target keyword appears naturally at 1-2% density."})

    overall_score = min(100, max(10, overall_score))
    grade = "Excellent" if overall_score >= 85 else ("Good" if overall_score >= 70 else ("Needs Improvement" if overall_score >= 50 else "Poor"))

    # Title & Meta Suggestions
    clean_title = re.sub(r'^(blog:|email:|guide:)', '', item.title, flags=re.I).strip()
    title_suggestions = [
        f"{clean_title}: The Ultimate Step-by-Step Guide for 2026",
        f"How to Master {clean_title} (Proven Framework & Insights)",
        f"10 Game-Changing Tips for {clean_title} You Need Today",
        f"Why Most Strategies for {clean_title} Fail (And How to Succeed)"
    ]

    meta_description_suggestions = [
        f"Looking to master {clean_title}? Discover proven strategies, expert insights, and actionable steps to elevate your workflow today.",
        f"Read our comprehensive guide to {clean_title}. Learn the core concepts, common pitfalls to avoid, and essential best practices."
    ]

    return SEOAuditResponse(
        overall_score=overall_score,
        grade=grade,
        word_count=total_words,
        character_count=total_chars,
        keyword_density=keyword_density,
        title_suggestions=title_suggestions,
        meta_description_suggestions=meta_description_suggestions,
        readability_score=readability_score,
        readability_grade=readability_grade,
        recommendations=recommendations
    )
