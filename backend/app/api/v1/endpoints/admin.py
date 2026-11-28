import logging
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, or_, and_

from app.core.database import get_db
from app.core.config import settings
from app.api.deps import get_current_active_admin
from app.models.user import User
from app.models.content import GeneratedContent, FavoriteContent
from app.models.template import ContentTemplate
from app.models.activity_log import ActivityLog
from app.models.system_setting import SystemSetting
from app.models.payment import PaymentRequest
from app.models.subscription import UserSubscription
from app.services.activity_service import log_activity
from app.schemas.admin import (
    AdminDashboardStats,
    AdminAnalyticsResponse,
    AdminUserListItem,
    AdminUserDetail,
    AdminContentListItem,
    AdminToolItem,
    AdminToolUpdate,
    ActivityLogResponse,
    AdminSettingsResponse,
    AdminSettingsUpdate
)
from app.schemas.common import PaginatedResponse

logger = logging.getLogger(__name__)
router = APIRouter()

# =========================================================================
# 1. ADMIN DASHBOARD STATS
# =========================================================================

@router.get("/dashboard", response_model=AdminDashboardStats)
def get_admin_dashboard_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """
    Returns platform-wide metrics and KPIs for the Admin Dashboard.
    """
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    # Core statistics
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_active_users = db.query(func.count(User.id)).filter(User.is_active == True).scalar() or 0
    total_blocked_users = db.query(func.count(User.id)).filter(User.is_active == False).scalar() or 0

    total_generated_content = db.query(func.count(GeneratedContent.id)).scalar() or 0
    total_ai_requests = total_generated_content
    total_favorites = db.query(func.count(FavoriteContent.id)).scalar() or 0
    total_content_generated_today = db.query(func.count(GeneratedContent.id))\
        .filter(GeneratedContent.created_at >= today_start).scalar() or 0
    total_words_generated = db.query(func.coalesce(func.sum(GeneratedContent.word_count), 0)).scalar() or 0

    # User registration statistics over last 7 days
    registrations_over_time = []
    for i in range(6, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        cnt = db.query(func.count(User.id))\
            .filter(User.created_at >= day_start, User.created_at < day_end)\
            .scalar() or 0
        registrations_over_time.append({
            "date": day_start.strftime("%b %d"),
            "users": cnt
        })

    # Tool usage statistics with count, word count, and share percentage
    tool_counts = db.query(
        GeneratedContent.tool_type,
        func.count(GeneratedContent.id).label("count"),
        func.coalesce(func.sum(GeneratedContent.word_count), 0).label("words")
    ).group_by(GeneratedContent.tool_type)\
     .order_by(desc("count"))\
     .all()

    tool_usage_stats = []
    for row in tool_counts:
        pct = round((row[1] / total_generated_content * 100), 1) if total_generated_content > 0 else 0.0
        tool_usage_stats.append({
            "tool_type": row[0],
            "name": row[0].replace("-", " ").title(),
            "count": row[1],
            "words": row[2],
            "percentage": pct
        })

    most_used_tools = tool_usage_stats[:5]

    # Content generation timeline over last 7 days
    content_generation_activity = []
    for i in range(6, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        cnt = db.query(func.count(GeneratedContent.id))\
            .filter(GeneratedContent.created_at >= day_start, GeneratedContent.created_at < day_end)\
            .scalar() or 0
        w_cnt = db.query(func.coalesce(func.sum(GeneratedContent.word_count), 0))\
            .filter(GeneratedContent.created_at >= day_start, GeneratedContent.created_at < day_end)\
            .scalar() or 0
        content_generation_activity.append({
            "date": day_start.strftime("%b %d"),
            "generations": cnt,
            "words": w_cnt
        })

    # Recent user activity (last 10 activity logs)
    logs = db.query(ActivityLog).order_by(desc(ActivityLog.created_at)).limit(10).all()
    recent_activity = []
    for l in logs:
        u_email = l.user.email if l.user else "System"
        u_name = l.user.name if l.user else "System"
        recent_activity.append({
            "id": l.id,
            "action": l.action,
            "description": l.description,
            "user_email": u_email,
            "user_name": u_name,
            "created_at": l.created_at.isoformat()
        })

    # Financial and billing metrics
    total_rev = db.query(func.coalesce(func.sum(PaymentRequest.amount_paid), 0.0))\
                  .filter(PaymentRequest.status == "approved")\
                  .scalar() or 0.0
    pending_p = db.query(func.count(PaymentRequest.id))\
                  .filter(PaymentRequest.status == "pending")\
                  .scalar() or 0
    approved_p = db.query(func.count(PaymentRequest.id))\
                   .filter(PaymentRequest.status == "approved")\
                   .scalar() or 0
    active_s = db.query(func.count(UserSubscription.id))\
                 .filter(UserSubscription.status == "active", UserSubscription.expiry_date > now)\
                 .scalar() or 0

    return AdminDashboardStats(
        total_users=total_users,
        total_active_users=total_active_users,
        total_blocked_users=total_blocked_users,
        total_generated_content=total_generated_content,
        total_ai_requests=total_ai_requests,
        total_favorites=total_favorites,
        total_content_generated_today=total_content_generated_today,
        total_words_generated=total_words_generated,
        registrations_over_time=registrations_over_time,
        tool_usage_stats=tool_usage_stats,
        most_used_tools=most_used_tools,
        recent_activity=recent_activity,
        content_generation_activity=content_generation_activity,
        total_revenue=float(total_rev),
        pending_payments=pending_p,
        approved_payments=approved_p,
        active_subscriptions=active_s
    )

# =========================================================================
# 2. USER MANAGEMENT
# =========================================================================

@router.get("/users", response_model=PaginatedResponse[AdminUserListItem])
def get_admin_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search user by name or email"),
    status: Optional[str] = Query(None, description="all, active, blocked"),
    role: Optional[str] = Query(None, description="all, user, admin"),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """View, search, filter, and paginate all platform users."""
    query = db.query(User)

    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                User.name.ilike(term),
                User.email.ilike(term)
            )
        )

    if status and status.lower() != "all":
        if status.lower() == "active":
            query = query.filter(User.is_active == True)
        elif status.lower() == "blocked":
            query = query.filter(User.is_active == False)

    if role and role.lower() != "all":
        query = query.filter(User.role == role.lower())

    total = query.count()
    users = query.order_by(desc(User.created_at))\
                 .offset((page - 1) * page_size)\
                 .limit(page_size)\
                 .all()

    # Aggregate content counts
    user_ids = [u.id for u in users]
    content_counts = {}
    word_counts = {}
    if user_ids:
        counts = db.query(
            GeneratedContent.user_id,
            func.count(GeneratedContent.id),
            func.coalesce(func.sum(GeneratedContent.word_count), 0)
        ).filter(GeneratedContent.user_id.in_(user_ids))\
         .group_by(GeneratedContent.user_id)\
         .all()
        for r in counts:
            content_counts[r[0]] = r[1]
            word_counts[r[0]] = r[2]

    items = []
    for u in users:
        items.append(AdminUserListItem(
            id=u.id,
            name=u.name,
            email=u.email,
            role=u.role,
            status="active" if u.is_active else "blocked",
            is_active=u.is_active,
            credits=u.credits,
            tier=u.tier,
            created_at=u.created_at,
            total_content_count=content_counts.get(u.id, 0),
            total_words=word_counts.get(u.id, 0)
        ))

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

@router.get("/users/{user_id}", response_model=AdminUserDetail)
def get_admin_user_detail(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """View comprehensive user profile, generated content, and activity trail."""
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    content_count = db.query(func.count(GeneratedContent.id)).filter(GeneratedContent.user_id == u.id).scalar() or 0
    total_words = db.query(func.coalesce(func.sum(GeneratedContent.word_count), 0))\
                    .filter(GeneratedContent.user_id == u.id).scalar() or 0

    recent_contents = db.query(GeneratedContent)\
        .filter(GeneratedContent.user_id == u.id)\
        .order_by(desc(GeneratedContent.created_at))\
        .limit(10)\
        .all()

    recent_logs = db.query(ActivityLog)\
        .filter(ActivityLog.user_id == u.id)\
        .order_by(desc(ActivityLog.created_at))\
        .limit(10)\
        .all()

    user_info = AdminUserListItem(
        id=u.id,
        name=u.name,
        email=u.email,
        role=u.role,
        status="active" if u.is_active else "blocked",
        is_active=u.is_active,
        credits=u.credits,
        tier=u.tier,
        created_at=u.created_at,
        total_content_count=content_count,
        total_words=total_words
    )

    contents_data = [{
        "id": c.id,
        "title": c.title,
        "tool_type": c.tool_type,
        "word_count": c.word_count,
        "language": c.language,
        "created_at": c.created_at.isoformat()
    } for c in recent_contents]

    logs_data = [{
        "id": l.id,
        "action": l.action,
        "description": l.description,
        "created_at": l.created_at.isoformat()
    } for l in recent_logs]

    return AdminUserDetail(
        user=user_info,
        recent_contents=contents_data,
        recent_logs=logs_data
    )

@router.put("/users/{user_id}/block")
def block_user(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """Block a user account and immediately invalidate all active login sessions."""
    if admin.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot block your own admin account."
        )

    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    u.is_active = False
    u.status = "blocked"
    u.token_version = (u.token_version or 1) + 1  # Revoke all active session tokens immediately
    u.updated_at = datetime.now(timezone.utc)
    db.commit()

    client_ip = request.client.host if request.client else None
    log_activity(
        db=db,
        action="USER_BLOCK",
        description=f"Admin {admin.email} blocked account {u.email}",
        user_id=u.id,
        ip_address=client_ip
    )

    return {"success": True, "message": f"User {u.email} has been blocked and sessions revoked."}

@router.put("/users/{user_id}/unblock")
def unblock_user(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """Unblock a user account."""
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    u.is_active = True
    u.status = "active"
    u.updated_at = datetime.now(timezone.utc)
    db.commit()

    client_ip = request.client.host if request.client else None
    log_activity(
        db=db,
        action="USER_UNBLOCK",
        description=f"Admin {admin.email} restored account {u.email}",
        user_id=u.id,
        ip_address=client_ip
    )

    return {"success": True, "message": f"User {u.email} has been restored to active status."}

@router.delete("/users/{user_id}")
def delete_user_by_admin(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """Permanently delete a user account and all associated contents."""
    if admin.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own admin account."
        )

    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    deleted_email = u.email
    db.delete(u)
    db.commit()

    client_ip = request.client.host if request.client else None
    log_activity(
        db=db,
        action="USER_DELETE",
        description=f"Admin {admin.email} permanently deleted user {deleted_email}",
        user_id=None,
        ip_address=client_ip
    )

    return {"success": True, "message": f"User {deleted_email} and all data were deleted."}

# =========================================================================
# 3. CONTENT MANAGEMENT
# =========================================================================

@router.get("/content", response_model=PaginatedResponse[AdminContentListItem])
def get_admin_content_list(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search in title or generated content"),
    tool_type: Optional[str] = Query(None, description="Filter by AI tool slug"),
    user_id: Optional[int] = Query(None, description="Filter by User ID"),
    date_filter: Optional[str] = Query(None, description="today, last_7_days, last_30_days, this_month"),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """View, search, filter, and manage all generated content across all users."""
    query = db.query(GeneratedContent).join(User, GeneratedContent.user_id == User.id)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                GeneratedContent.title.ilike(term),
                GeneratedContent.generated_content.ilike(term)
            )
        )

    if tool_type and tool_type.strip() and tool_type.lower() != "all":
        query = query.filter(GeneratedContent.tool_type == tool_type.strip())

    if user_id:
        query = query.filter(GeneratedContent.user_id == user_id)

    now = datetime.now(timezone.utc)
    if date_filter == "today":
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        query = query.filter(GeneratedContent.created_at >= today_start)
    elif date_filter == "last_7_days":
        query = query.filter(GeneratedContent.created_at >= (now - timedelta(days=7)))
    elif date_filter == "last_30_days":
        query = query.filter(GeneratedContent.created_at >= (now - timedelta(days=30)))
    elif date_filter == "this_month":
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        query = query.filter(GeneratedContent.created_at >= month_start)

    total = query.count()
    items_raw = query.order_by(desc(GeneratedContent.created_at))\
                     .offset((page - 1) * page_size)\
                     .limit(page_size)\
                     .all()

    items = []
    for c in items_raw:
        items.append(AdminContentListItem(
            id=c.id,
            user_id=c.user_id,
            user_name=c.user.name if c.user else None,
            user_email=c.user.email if c.user else "Deleted User",
            tool_type=c.tool_type,
            title=c.title,
            input_data=c.input_data,
            generated_content=c.generated_content,
            word_count=c.word_count,
            language=c.language,
            is_favorite=c.is_favorite,
            created_at=c.created_at
        ))

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

@router.get("/content/{content_id}", response_model=AdminContentListItem)
def get_admin_content_detail(
    content_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """View complete detail of any generated content item."""
    c = db.query(GeneratedContent).filter(GeneratedContent.id == content_id).first()
    if not c:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Content not found")

    return AdminContentListItem(
        id=c.id,
        user_id=c.user_id,
        user_name=c.user.name if c.user else None,
        user_email=c.user.email if c.user else "Deleted User",
        tool_type=c.tool_type,
        title=c.title,
        input_data=c.input_data,
        generated_content=c.generated_content,
        word_count=c.word_count,
        language=c.language,
        is_favorite=c.is_favorite,
        created_at=c.created_at
    )

@router.delete("/content/{content_id}")
def delete_content_by_admin(
    content_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """Admin can delete inappropriate or flagged content."""
    c = db.query(GeneratedContent).filter(GeneratedContent.id == content_id).first()
    if not c:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Content not found")

    content_title = c.title
    db.delete(c)
    db.commit()

    client_ip = request.client.host if request.client else None
    log_activity(
        db=db,
        action="CONTENT_DELETE",
        description=f"Admin {admin.email} deleted content ID {content_id}: '{content_title[:40]}'",
        user_id=admin.id,
        ip_address=client_ip
    )

    return {"success": True, "message": f"Content item #{content_id} was deleted."}

# =========================================================================
# 4. AI TOOL MANAGEMENT
# =========================================================================

@router.get("/tools", response_model=List[AdminToolItem])
def get_admin_tools(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """View all 18 available AI tools, their database active status, and usage statistics."""
    templates = db.query(ContentTemplate).order_by(ContentTemplate.id.asc()).all()

    # Calculate usage metrics per tool
    usage_stats = db.query(
        GeneratedContent.tool_type,
        func.count(GeneratedContent.id).label("count"),
        func.coalesce(func.sum(GeneratedContent.word_count), 0).label("words")
    ).group_by(GeneratedContent.tool_type).all()

    usage_map = {r[0]: (r[1], r[2]) for r in usage_stats}

    result = []
    for t in templates:
        counts = usage_map.get(t.slug, (0, 0))
        result.append(AdminToolItem(
            id=t.id,
            slug=t.slug,
            name=t.name,
            description=t.description,
            category=t.category,
            icon=t.icon,
            is_active=t.is_active,
            is_premium=t.is_premium,
            usage_count=counts[0],
            total_words=counts[1]
        ))
    return result

@router.put("/tools/{tool_id_or_slug}", response_model=AdminToolItem)
def update_admin_tool_status(
    tool_id_or_slug: str,
    update_data: AdminToolUpdate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """Enable or disable an AI tool dynamically in the database."""
    if tool_id_or_slug.isdigit():
        tool = db.query(ContentTemplate).filter(ContentTemplate.id == int(tool_id_or_slug)).first()
    else:
        tool = db.query(ContentTemplate).filter(ContentTemplate.slug == tool_id_or_slug).first()

    if not tool:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="AI Tool not found")

    tool.is_active = update_data.is_active
    if update_data.is_premium is not None:
        tool.is_premium = update_data.is_premium

    db.commit()
    db.refresh(tool)

    client_ip = request.client.host if request.client else None
    action_text = "ENABLED" if tool.is_active else "DISABLED"
    log_activity(
        db=db,
        action="TOOL_STATUS_UPDATE",
        description=f"Admin {admin.email} {action_text} AI tool '{tool.name}'",
        user_id=admin.id,
        ip_address=client_ip
    )

    # Compute usage count
    cnt = db.query(func.count(GeneratedContent.id)).filter(GeneratedContent.tool_type == tool.slug).scalar() or 0
    words = db.query(func.coalesce(func.sum(GeneratedContent.word_count), 0))\
              .filter(GeneratedContent.tool_type == tool.slug).scalar() or 0

    return AdminToolItem(
        id=tool.id,
        slug=tool.slug,
        name=tool.name,
        description=tool.description,
        category=tool.category,
        icon=tool.icon,
        is_active=tool.is_active,
        is_premium=tool.is_premium,
        usage_count=cnt,
        total_words=words
    )

# =========================================================================
# 5. PLATFORM ANALYTICS
# =========================================================================

@router.get("/analytics", response_model=AdminAnalyticsResponse)
def get_admin_analytics(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """Platform-wide analytical curves, tool performance, and language distributions."""
    now = datetime.now(timezone.utc)

    # 1. 14-day user growth
    user_growth = []
    for i in range(13, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        cnt = db.query(func.count(User.id))\
            .filter(User.created_at >= day_start, User.created_at < day_end)\
            .scalar() or 0
        user_growth.append({
            "date": day_start.strftime("%b %d"),
            "new_users": cnt
        })

    # 2. 14-day content trends
    content_trends = []
    for i in range(13, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        cnt = db.query(func.count(GeneratedContent.id))\
            .filter(GeneratedContent.created_at >= day_start, GeneratedContent.created_at < day_end)\
            .scalar() or 0
        words = db.query(func.coalesce(func.sum(GeneratedContent.word_count), 0))\
            .filter(GeneratedContent.created_at >= day_start, GeneratedContent.created_at < day_end)\
            .scalar() or 0
        content_trends.append({
            "date": day_start.strftime("%b %d"),
            "generations": cnt,
            "words": words
        })

    # 3. Tool performance
    total_gens = db.query(func.count(GeneratedContent.id)).scalar() or 1
    tool_performance_raw = db.query(
        GeneratedContent.tool_type,
        func.count(GeneratedContent.id).label("count"),
        func.coalesce(func.sum(GeneratedContent.word_count), 0).label("words")
    ).group_by(GeneratedContent.tool_type)\
     .order_by(desc("count"))\
     .all()

    tool_performance = [{
        "tool": r[0].replace("-", " ").title(),
        "slug": r[0],
        "count": r[1],
        "words": r[2],
        "share": round((r[1] / total_gens * 100), 1)
    } for r in tool_performance_raw]

    # 4. Language breakdown
    lang_raw = db.query(
        GeneratedContent.language,
        func.count(GeneratedContent.id).label("count")
    ).group_by(GeneratedContent.language).all()

    language_breakdown = [{
        "language": r[0],
        "count": r[1],
        "percentage": round((r[1] / total_gens * 100), 1)
    } for r in lang_raw]

    # 5. Top generating users
    top_users_raw = db.query(
        User.id,
        User.name,
        User.email,
        func.count(GeneratedContent.id).label("count"),
        func.coalesce(func.sum(GeneratedContent.word_count), 0).label("words")
    ).join(GeneratedContent, GeneratedContent.user_id == User.id)\
     .group_by(User.id)\
     .order_by(desc("count"))\
     .limit(5)\
     .all()

    top_generating_users = [{
        "user_id": r[0],
        "name": r[1] or r[2].split("@")[0],
        "email": r[2],
        "count": r[3],
        "words": r[4]
    } for r in top_users_raw]

    return AdminAnalyticsResponse(
        user_growth=user_growth,
        content_trends=content_trends,
        tool_performance=tool_performance,
        language_breakdown=language_breakdown,
        top_generating_users=top_generating_users
    )

# =========================================================================
# 6. ACTIVITY LOGS
# =========================================================================

@router.get("/activity-logs", response_model=PaginatedResponse[ActivityLogResponse])
def get_admin_activity_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search in description or action"),
    action: Optional[str] = Query(None, description="Filter by action code"),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """View and filter chronological security and operational audit logs."""
    query = db.query(ActivityLog).outerjoin(User, ActivityLog.user_id == User.id)

    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                ActivityLog.description.ilike(term),
                ActivityLog.action.ilike(term)
            )
        )

    if action and action.strip() and action.upper() != "ALL":
        query = query.filter(ActivityLog.action == action.strip().upper())

    total = query.count()
    logs = query.order_by(desc(ActivityLog.created_at))\
                .offset((page - 1) * page_size)\
                .limit(page_size)\
                .all()

    items = []
    for l in logs:
        items.append(ActivityLogResponse(
            id=l.id,
            user_id=l.user_id,
            user_email=l.user.email if l.user else None,
            user_name=l.user.name if l.user else None,
            action=l.action,
            description=l.description,
            ip_address=l.ip_address,
            created_at=l.created_at
        ))

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

# =========================================================================
# 7. ADMIN SETTINGS
# =========================================================================

@router.get("/settings", response_model=AdminSettingsResponse)
def get_admin_settings(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """View application configuration, active Gemini model, and operational modes."""
    settings_records = db.query(SystemSetting).all()
    s_map = {s.key: s.value for s in settings_records}

    gemini_model = s_map.get("gemini_model", settings.GEMINI_MODEL)
    gemini_fallback_model = s_map.get("gemini_fallback_model", settings.GEMINI_FALLBACK_MODEL)
    maintenance_mode = s_map.get("maintenance_mode", "false").lower() == "true"
    starter_credits = int(s_map.get("starter_credits", "50"))
    max_daily_requests = int(s_map.get("max_daily_requests", "100"))

    api_configured = bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY not in ["", "dummy_key", "your_gemini_api_key_here"])

    return AdminSettingsResponse(
        gemini_model=gemini_model,
        gemini_fallback_model=gemini_fallback_model,
        maintenance_mode=maintenance_mode,
        starter_credits=starter_credits,
        max_daily_requests=max_daily_requests,
        api_key_configured=api_configured
    )

@router.put("/settings", response_model=AdminSettingsResponse)
def update_admin_settings(
    payload: AdminSettingsUpdate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_active_admin)
):
    """Update system settings and persist to database."""
    updates = {}
    if payload.gemini_model is not None:
        updates["gemini_model"] = payload.gemini_model.strip()
    if payload.gemini_fallback_model is not None:
        updates["gemini_fallback_model"] = payload.gemini_fallback_model.strip()
    if payload.maintenance_mode is not None:
        updates["maintenance_mode"] = "true" if payload.maintenance_mode else "false"
    if payload.starter_credits is not None:
        updates["starter_credits"] = str(payload.starter_credits)
    if payload.max_daily_requests is not None:
        updates["max_daily_requests"] = str(payload.max_daily_requests)

    for k, v in updates.items():
        rec = db.query(SystemSetting).filter(SystemSetting.key == k).first()
        if not rec:
            rec = SystemSetting(key=k, value=v)
            db.add(rec)
        else:
            rec.value = v
    db.commit()

    client_ip = request.client.host if request.client else None
    log_activity(
        db=db,
        action="SETTINGS_UPDATE",
        description=f"Admin {admin.email} updated platform configuration",
        user_id=admin.id,
        ip_address=client_ip
    )

    return get_admin_settings(db=db, admin=admin)
