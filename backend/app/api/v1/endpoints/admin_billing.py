from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from app.core.database import get_db
from app.api.deps import get_current_active_admin
from app.models.user import User
from app.models.subscription import SubscriptionPlan, UserSubscription, PlanFeature
from app.models.payment import PaymentMethod, PaymentRequest
from app.models.credit_transaction import CreditTransaction
from app.models.template import ContentTemplate
from app.schemas.billing import (
    SubscriptionPlanCreate,
    SubscriptionPlanUpdate,
    SubscriptionPlanResponse,
    PaymentMethodCreate,
    PaymentMethodUpdate,
    PaymentMethodResponse,
    PaymentRequestReview,
    PaymentRequestResponse,
    CreditAdjustmentRequest,
    SubscriptionAdjustmentRequest,
    ToolCreditCostUpdate,
    BillingStatsResponse
)
from app.services.billing_service import (
    apply_subscription_to_user,
    log_credit_transaction,
    get_user_active_subscription
)
from app.services.activity_service import log_activity

router = APIRouter()

# =========================================================================
# 1. PAYMENT REQUESTS MANAGEMENT (Approve / Reject / View)
# =========================================================================

@router.get("/payments")
def list_payment_requests(
    status_filter: Optional[str] = Query(None, alias="status"),
    payment_method_id: Optional[int] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """List all user payment requests with status and method filtering."""
    query = db.query(PaymentRequest)

    if status_filter and status_filter.lower() != "all":
        query = query.filter(PaymentRequest.status == status_filter.lower())

    if payment_method_id:
        query = query.filter(PaymentRequest.payment_method_id == payment_method_id)

    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (PaymentRequest.transaction_id.ilike(s)) |
            (PaymentRequest.email.ilike(s)) |
            (PaymentRequest.full_name.ilike(s)) |
            (PaymentRequest.sender_account.ilike(s))
        )

    total = query.count()
    items = query.order_by(desc(PaymentRequest.created_at))\
                 .offset((page - 1) * page_size)\
                 .limit(page_size)\
                 .all()

    results = []
    for r in items:
        res = PaymentRequestResponse.model_validate(r)
        res.plan_name = r.plan.name if r.plan else "Deleted Plan"
        res.payment_method_name = r.payment_method.name if r.payment_method else "Unknown"
        res.reviewer_name = r.reviewer.name if r.reviewer else None
        results.append(res)

    return {
        "items": results,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size)
    }


@router.get("/payments/{payment_id}", response_model=PaymentRequestResponse)
def get_payment_request(
    payment_id: int,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """View payment request details with uploaded proof image."""
    req = db.query(PaymentRequest).filter(PaymentRequest.id == payment_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Payment request not found")

    res = PaymentRequestResponse.model_validate(req)
    res.plan_name = req.plan.name if req.plan else "Deleted Plan"
    res.payment_method_name = req.payment_method.name if req.payment_method else "Unknown"
    res.reviewer_name = req.reviewer.name if req.reviewer else None
    return res


@router.put("/payments/{payment_id}/review", response_model=PaymentRequestResponse)
def review_payment_request(
    payment_id: int,
    data: PaymentRequestReview,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """
    Approve or Reject a payment verification request.
    When approved:
    1. Status changes to 'approved'.
    2. User subscription is activated (with duration stacking).
    3. Credits are allocated to the user.
    4. Features unlocked.
    5. Activity log and credit transaction recorded.
    6. Double-approval strictly prevented.
    """
    req = db.query(PaymentRequest).filter(PaymentRequest.id == payment_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Payment request not found")

    if req.status == "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This payment request has already been approved and cannot be approved again."
        )

    user = db.query(User).filter(User.id == req.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Associated user account no longer exists")

    now = datetime.now(timezone.utc)

    if data.action == "approve":
        if not req.plan:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Associated subscription plan is missing or deleted."
            )

        # 1. Update payment status
        req.status = "approved"
        req.rejection_reason = None
        req.reviewed_by = current_admin.id
        req.reviewed_at = now
        db.commit()

        # 2. Activate subscription and add credits
        apply_subscription_to_user(
            db=db,
            user=user,
            plan=req.plan,
            admin_id=current_admin.id,
            note=f"Approved Payment #{req.id} (TrxID: {req.transaction_id})"
        )

        log_activity(
            db=db,
            action="PAYMENT_APPROVED",
            description=f"Admin '{current_admin.name}' approved payment #{req.id} ({req.amount_paid} {req.currency}) for user '{user.email}'.",
            user_id=user.id,
            admin_id=current_admin.id
        )

    elif data.action == "reject":
        if not data.rejection_reason or not data.rejection_reason.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A rejection reason must be provided when rejecting a payment."
            )

        req.status = "rejected"
        req.rejection_reason = data.rejection_reason.strip()
        req.reviewed_by = current_admin.id
        req.reviewed_at = now
        db.commit()

        log_activity(
            db=db,
            action="PAYMENT_REJECTED",
            description=f"Admin '{current_admin.name}' rejected payment #{req.id} for user '{user.email}'. Reason: {req.rejection_reason}",
            user_id=user.id,
            admin_id=current_admin.id
        )

    db.refresh(req)
    res = PaymentRequestResponse.model_validate(req)
    res.plan_name = req.plan.name if req.plan else "Deleted Plan"
    res.payment_method_name = req.payment_method.name if req.payment_method else "Unknown"
    res.reviewer_name = current_admin.name
    return res


# =========================================================================
# 2. DYNAMIC SUBSCRIPTION PLAN MANAGEMENT (CRUD)
# =========================================================================

@router.get("/plans", response_model=List[SubscriptionPlanResponse])
def list_all_plans(
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Admin endpoint to view all subscription plans including inactive ones."""
    plans = db.query(SubscriptionPlan).order_by(SubscriptionPlan.id.asc()).all()
    return plans


@router.post("/plans", response_model=SubscriptionPlanResponse, status_code=status.HTTP_201_CREATED)
def create_subscription_plan(
    data: SubscriptionPlanCreate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Create a new custom subscription plan."""
    plan = SubscriptionPlan(
        name=data.name.strip(),
        description=data.description,
        price=data.price,
        currency=data.currency.upper(),
        original_price=data.original_price or data.price,
        discount_percentage=data.discount_percentage or 0.0,
        final_price=data.final_price,
        credit_amount=data.credit_amount,
        duration_value=data.duration_value,
        duration_unit=data.duration_unit.lower(),
        features=data.features.strip(),
        is_active=data.is_active,
        is_promotional=data.is_promotional
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)

    log_activity(
        db=db,
        action="PLAN_CREATED",
        description=f"Admin '{current_admin.name}' created subscription plan '{plan.name}' ({plan.price} {plan.currency}, {plan.credit_amount} credits).",
        user_id=current_admin.id,
        admin_id=current_admin.id
    )
    return plan


@router.put("/plans/{plan_id}", response_model=SubscriptionPlanResponse)
def update_subscription_plan(
    plan_id: int,
    data: SubscriptionPlanUpdate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Update subscription plan details, pricing, credits, features, or promotional status."""
    plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")

    if data.name is not None: plan.name = data.name.strip()
    if data.description is not None: plan.description = data.description
    if data.price is not None: plan.price = data.price
    if data.currency is not None: plan.currency = data.currency.upper()
    if data.original_price is not None: plan.original_price = data.original_price
    if data.discount_percentage is not None: plan.discount_percentage = data.discount_percentage
    if data.final_price is not None: plan.final_price = data.final_price
    if data.credit_amount is not None: plan.credit_amount = data.credit_amount
    if data.duration_value is not None: plan.duration_value = data.duration_value
    if data.duration_unit is not None: plan.duration_unit = data.duration_unit.lower()
    if data.features is not None: plan.features = data.features.strip()
    if data.is_active is not None: plan.is_active = data.is_active
    if data.is_promotional is not None: plan.is_promotional = data.is_promotional

    plan.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(plan)

    log_activity(
        db=db,
        action="PLAN_UPDATED",
        description=f"Admin '{current_admin.name}' updated subscription plan '{plan.name}'.",
        user_id=current_admin.id,
        admin_id=current_admin.id
    )
    return plan


@router.delete("/plans/{plan_id}")
def delete_subscription_plan(
    plan_id: int,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Delete a subscription plan."""
    plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")

    plan_name = plan.name
    db.delete(plan)
    db.commit()

    log_activity(
        db=db,
        action="PLAN_DELETED",
        description=f"Admin '{current_admin.name}' deleted subscription plan '{plan_name}'.",
        user_id=current_admin.id,
        admin_id=current_admin.id
    )
    return {"success": True, "message": f"Plan '{plan_name}' deleted successfully."}


# =========================================================================
# 3. PAYMENT METHOD MANAGEMENT (CRUD)
# =========================================================================

@router.get("/payment-methods", response_model=List[PaymentMethodResponse])
def list_all_payment_methods(
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """List all payment methods (bKash, Nagad, Rocket, Bank)."""
    return db.query(PaymentMethod).order_by(PaymentMethod.id.asc()).all()


@router.post("/payment-methods", response_model=PaymentMethodResponse, status_code=status.HTTP_201_CREATED)
def create_payment_method(
    data: PaymentMethodCreate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Add a new manual payment account."""
    method = PaymentMethod(
        name=data.name.strip(),
        type=data.type.lower(),
        account_number=data.account_number.strip(),
        account_name=data.account_name.strip() if data.account_name else None,
        bank_name=data.bank_name.strip() if data.bank_name else None,
        branch_name=data.branch_name.strip() if data.branch_name else None,
        routing_number=data.routing_number.strip() if data.routing_number else None,
        instructions=data.instructions,
        is_active=data.is_active
    )
    db.add(method)
    db.commit()
    db.refresh(method)

    log_activity(
        db=db,
        action="PAYMENT_METHOD_CREATED",
        description=f"Admin '{current_admin.name}' created payment method '{method.name}' ({method.type}).",
        user_id=current_admin.id,
        admin_id=current_admin.id
    )
    return method


@router.put("/payment-methods/{method_id}", response_model=PaymentMethodResponse)
def update_payment_method(
    method_id: int,
    data: PaymentMethodUpdate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Update account number, instructions, or active status of a payment method."""
    method = db.query(PaymentMethod).filter(PaymentMethod.id == method_id).first()
    if not method:
        raise HTTPException(status_code=404, detail="Payment method not found")

    if data.name is not None: method.name = data.name.strip()
    if data.type is not None: method.type = data.type.lower()
    if data.account_number is not None: method.account_number = data.account_number.strip()
    if data.account_name is not None: method.account_name = data.account_name.strip()
    if data.bank_name is not None: method.bank_name = data.bank_name.strip()
    if data.branch_name is not None: method.branch_name = data.branch_name.strip()
    if data.routing_number is not None: method.routing_number = data.routing_number.strip()
    if data.instructions is not None: method.instructions = data.instructions
    if data.is_active is not None: method.is_active = data.is_active

    method.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(method)

    log_activity(
        db=db,
        action="PAYMENT_METHOD_UPDATED",
        description=f"Admin '{current_admin.name}' updated payment method '{method.name}'.",
        user_id=current_admin.id,
        admin_id=current_admin.id
    )
    return method


@router.delete("/payment-methods/{method_id}")
def delete_payment_method(
    method_id: int,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Delete a payment method."""
    method = db.query(PaymentMethod).filter(PaymentMethod.id == method_id).first()
    if not method:
        raise HTTPException(status_code=404, detail="Payment method not found")

    name = method.name
    db.delete(method)
    db.commit()

    log_activity(
        db=db,
        action="PAYMENT_METHOD_DELETED",
        description=f"Admin '{current_admin.name}' deleted payment method '{name}'.",
        user_id=current_admin.id,
        admin_id=current_admin.id
    )
    return {"success": True, "message": f"Payment method '{name}' deleted."}


# =========================================================================
# 4. USER CREDIT & SUBSCRIPTION ADJUSTMENTS (Bonus / Free / Custom Plans)
# =========================================================================

@router.post("/users/{user_id}/adjust-credits")
def adjust_user_credits(
    user_id: int,
    data: CreditAdjustmentRequest,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """
    Manually add or remove credits from a user's account.
    Supports bonus credits, promotional credits, free credits, or manual corrections.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # If admin account, notify that admin already enjoys unlimited credits
    if user.role == "admin":
        return {"success": True, "message": "Admin user already enjoys unlimited credits.", "credit_balance": 999999}

    user.credits = max(0, user.credits + data.amount)
    db.commit()
    db.refresh(user)

    tx = log_credit_transaction(
        db=db,
        user_id=user.id,
        amount=data.amount,
        transaction_type=data.adjustment_type,
        description=f"Admin '{current_admin.name}' ({data.adjustment_type}): {data.description}",
        balance_after=user.credits
    )

    log_activity(
        db=db,
        action="CREDITS_ADJUSTED",
        description=f"Admin '{current_admin.name}' adjusted credits for '{user.email}' by {data.amount:+d}. New balance: {user.credits}. Reason: {data.description}",
        user_id=user.id,
        admin_id=current_admin.id
    )

    return {
        "success": True,
        "message": f"Credits successfully adjusted by {data.amount:+d}.",
        "credit_balance": user.credits,
        "transaction_id": tx.id
    }


@router.post("/users/{user_id}/adjust-subscription")
def adjust_user_subscription(
    user_id: int,
    data: SubscriptionAdjustmentRequest,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """
    Manually assign a plan, extend subscription days, or grant free promotional access.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    now = datetime.now(timezone.utc)

    if data.plan_id:
        plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == data.plan_id).first()
        if not plan:
            raise HTTPException(status_code=404, detail="Plan not found")
        sub = apply_subscription_to_user(
            db=db,
            user=user,
            plan=plan,
            admin_id=current_admin.id,
            note=f"Manual Admin Grant: {data.reason}"
        )
        return {
            "success": True,
            "message": f"Plan '{plan.name}' successfully assigned to user.",
            "expiry_date": sub.expiry_date
        }

    elif data.extend_days:
        existing_sub = get_user_active_subscription(db, user.id)
        if existing_sub:
            exp = existing_sub.expiry_date
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            base_date = exp if exp > now else now
            existing_sub.expiry_date = base_date + timedelta(days=data.extend_days)
            existing_sub.status = "active"
            db.commit()
            db.refresh(existing_sub)
            sub = existing_sub
        else:
            sub = UserSubscription(
                user_id=user.id,
                plan_id=None,
                start_date=now,
                expiry_date=now + timedelta(days=data.extend_days),
                status="active"
            )
            db.add(sub)
            db.commit()
            db.refresh(sub)

        log_activity(
            db=db,
            action="SUBSCRIPTION_EXTENDED",
            description=f"Admin '{current_admin.name}' extended subscription for '{user.email}' by {data.extend_days} days. Reason: {data.reason}",
            user_id=user.id,
            admin_id=current_admin.id
        )
        return {
            "success": True,
            "message": f"Subscription extended by {data.extend_days} days.",
            "expiry_date": sub.expiry_date
        }

    raise HTTPException(status_code=400, detail="Must provide either plan_id or extend_days.")


@router.get("/users/{user_id}/billing-details")
def get_user_billing_details(
    user_id: int,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """View full billing profile for a user: active subscription, payment requests, and credit transactions."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    sub = get_user_active_subscription(db, user.id)
    payments = db.query(PaymentRequest).filter(PaymentRequest.user_id == user.id).order_by(desc(PaymentRequest.created_at)).all()
    credits_tx = db.query(CreditTransaction).filter(CreditTransaction.user_id == user.id).order_by(desc(CreditTransaction.created_at)).limit(30).all()

    return {
        "user_id": user.id,
        "email": user.email,
        "credits": user.credits,
        "tier": user.tier,
        "active_subscription": {
            "id": sub.id if sub else None,
            "plan_name": sub.plan.name if sub and sub.plan else "None",
            "start_date": sub.start_date if sub else None,
            "expiry_date": sub.expiry_date if sub else None,
            "status": sub.status if sub else "none"
        } if sub else None,
        "payment_requests": [
            {
                "id": p.id,
                "amount": p.amount_paid,
                "currency": p.currency,
                "status": p.status,
                "transaction_id": p.transaction_id,
                "created_at": p.created_at
            }
            for p in payments
        ],
        "credit_history": [
            {
                "id": c.id,
                "amount": c.amount,
                "balance_after": c.balance_after,
                "type": c.transaction_type,
                "description": c.description,
                "created_at": c.created_at
            }
            for c in credits_tx
        ]
    }


# =========================================================================
# 5. AI TOOL CREDIT COST CONFIGURATION
# =========================================================================

@router.get("/tools/credit-costs")
def list_tool_credit_costs(
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """List all AI tools and their configurable credit costs."""
    tools = db.query(ContentTemplate).order_by(ContentTemplate.id.asc()).all()
    return [
        {
            "id": t.id,
            "slug": t.slug,
            "name": t.name,
            "category": t.category,
            "credit_cost": t.credit_cost or 1,
            "is_premium": t.is_premium,
            "is_active": t.is_active
        }
        for t in tools
    ]


@router.put("/tools/{slug}/credit-cost")
def update_tool_credit_cost(
    slug: str,
    data: ToolCreditCostUpdate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Set or change credit cost for a specific AI tool."""
    tool = db.query(ContentTemplate).filter(ContentTemplate.slug == slug).first()
    if not tool:
        raise HTTPException(status_code=404, detail="AI tool not found")

    tool.credit_cost = data.credit_cost
    if data.is_active is not None:
        tool.is_active = data.is_active
    db.commit()
    db.refresh(tool)

    log_activity(
        db=db,
        action="TOOL_CREDIT_COST_UPDATED",
        description=f"Admin '{current_admin.name}' updated tool '{tool.name}' credit cost to {tool.credit_cost} (active: {tool.is_active}).",
        user_id=current_admin.id,
        admin_id=current_admin.id
    )

    return {
        "success": True,
        "slug": tool.slug,
        "name": tool.name,
        "credit_cost": tool.credit_cost,
        "is_active": tool.is_active
    }


# =========================================================================
# 6. BILLING & PAYMENT FINANCIAL STATS
# =========================================================================

@router.get("/billing/stats", response_model=BillingStatsResponse)
def get_billing_dashboard_stats(
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Aggregates revenue, payment requests, active subscriptions, and credits distributed."""
    now = datetime.now(timezone.utc)

    # 1. Total revenue from approved payments
    total_rev = db.query(func.coalesce(func.sum(PaymentRequest.amount_paid), 0.0))\
                  .filter(PaymentRequest.status == "approved")\
                  .scalar() or 0.0

    # 2. Counts by payment status
    pending_count = db.query(func.count(PaymentRequest.id))\
                      .filter(PaymentRequest.status == "pending")\
                      .scalar() or 0

    approved_count = db.query(func.count(PaymentRequest.id))\
                       .filter(PaymentRequest.status == "approved")\
                       .scalar() or 0

    rejected_count = db.query(func.count(PaymentRequest.id))\
                       .filter(PaymentRequest.status == "rejected")\
                       .scalar() or 0

    # 3. Active vs Expired subscriptions
    active_subs = db.query(func.count(UserSubscription.id))\
                    .filter(UserSubscription.status == "active", UserSubscription.expiry_date > now)\
                    .scalar() or 0

    expired_subs = db.query(func.count(UserSubscription.id))\
                     .filter((UserSubscription.status == "expired") | (UserSubscription.expiry_date <= now))\
                     .scalar() or 0

    # 4. Total credits distributed via subscriptions/bonuses
    total_credits_dist = db.query(func.coalesce(func.sum(CreditTransaction.amount), 0))\
                           .filter(CreditTransaction.amount > 0)\
                           .scalar() or 0

    # 5. Most popular plan
    popular_plan_row = db.query(SubscriptionPlan.name, func.count(PaymentRequest.id))\
                         .join(PaymentRequest, PaymentRequest.plan_id == SubscriptionPlan.id)\
                         .filter(PaymentRequest.status == "approved")\
                         .group_by(SubscriptionPlan.name)\
                         .order_by(desc(func.count(PaymentRequest.id)))\
                         .first()
    most_popular_plan = popular_plan_row[0] if popular_plan_row else "None yet"

    # 6. Recent 5 payments
    recent_p = db.query(PaymentRequest)\
                 .order_by(desc(PaymentRequest.created_at))\
                 .limit(5)\
                 .all()

    recent_payments = []
    for p in recent_p:
        recent_payments.append({
            "id": p.id,
            "full_name": p.full_name,
            "email": p.email,
            "amount": p.amount_paid,
            "currency": p.currency,
            "status": p.status,
            "method": p.payment_method.name if p.payment_method else "Unknown",
            "created_at": p.created_at.strftime("%Y-%m-%d %H:%M")
        })

    return BillingStatsResponse(
        total_revenue=float(total_rev),
        pending_payments_count=pending_count,
        approved_payments_count=approved_count,
        rejected_payments_count=rejected_count,
        active_subscriptions_count=active_subs,
        expired_subscriptions_count=expired_subs,
        total_credits_distributed=total_credits_dist,
        most_popular_plan=most_popular_plan,
        recent_payments=recent_payments
    )
