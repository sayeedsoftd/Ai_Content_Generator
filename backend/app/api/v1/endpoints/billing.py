from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.subscription import SubscriptionPlan, UserSubscription
from app.models.payment import PaymentMethod, PaymentRequest
from app.models.credit_transaction import CreditTransaction
from app.models.template import ContentTemplate
from app.schemas.billing import (
    SubscriptionPlanResponse,
    PaymentMethodResponse,
    PaymentRequestSubmit,
    PaymentRequestResponse,
    UserSubscriptionResponse,
    CreditTransactionResponse,
)
from app.services.billing_service import get_user_active_subscription
from app.services.activity_service import log_activity

router = APIRouter()

# =========================================================================
# PUBLIC / USER PRICING & PAYMENT METHODS
# =========================================================================

@router.get("/plans", response_model=List[SubscriptionPlanResponse])
def get_available_plans(db: Session = Depends(get_db)):
    """Fetch all currently active subscription plans for users."""
    plans = db.query(SubscriptionPlan)\
              .filter(SubscriptionPlan.is_active == True)\
              .order_by(SubscriptionPlan.final_price.asc())\
              .all()
    return plans


@router.get("/payment-methods", response_model=List[PaymentMethodResponse])
def get_active_payment_methods(db: Session = Depends(get_db)):
    """Fetch all currently active manual payment accounts (bKash, Nagad, Rocket, Bank)."""
    methods = db.query(PaymentMethod)\
                .filter(PaymentMethod.is_active == True)\
                .order_by(PaymentMethod.id.asc())\
                .all()
    return methods


@router.get("/tools-pricing")
def get_tools_pricing(db: Session = Depends(get_db)):
    """Returns list of AI tools with their configured credit costs."""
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


# =========================================================================
# USER SUBSCRIPTION & CREDIT STATUS
# =========================================================================

@router.get("/my-subscription", response_model=UserSubscriptionResponse)
def get_my_subscription(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns the authenticated user's current subscription details and expiry."""
    sub = get_user_active_subscription(db, current_user.id)
    now = datetime.now(timezone.utc)

    if sub:
        exp = sub.expiry_date
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        diff = exp - now
        remaining_days = max(0, diff.days + (1 if diff.seconds > 0 else 0))
        
        allowed_tools = ["all"]
        if sub.plan and sub.plan.features:
            allowed_tools = [s.strip() for s in sub.plan.features.split(",") if s.strip()]

        return UserSubscriptionResponse(
            id=sub.id,
            user_id=current_user.id,
            plan_id=sub.plan_id,
            plan_name=sub.plan.name if sub.plan else "Custom Subscription",
            start_date=sub.start_date,
            expiry_date=sub.expiry_date,
            status=sub.status,
            is_active=True,
            remaining_days=remaining_days,
            allowed_tools=allowed_tools,
            credits_remaining=current_user.credits
        )

    return UserSubscriptionResponse(
        id=None,
        user_id=current_user.id,
        plan_id=None,
        plan_name="Free Plan (No Active Subscription)",
        start_date=None,
        expiry_date=None,
        status="none",
        is_active=False,
        remaining_days=0,
        allowed_tools=["blog-generator", "email-generator", "caption-generator", "content-rewrite", "summarizer"],
        credits_remaining=current_user.credits
    )


@router.get("/my-payments", response_model=List[PaymentRequestResponse])
def get_my_payments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List authenticated user's manual payment requests and review statuses."""
    requests = db.query(PaymentRequest)\
                 .filter(PaymentRequest.user_id == current_user.id)\
                 .order_by(desc(PaymentRequest.created_at))\
                 .all()
    
    results = []
    for r in requests:
        res = PaymentRequestResponse.model_validate(r)
        res.plan_name = r.plan.name if r.plan else "Deleted Plan"
        res.payment_method_name = r.payment_method.name if r.payment_method else "Unknown Method"
        res.reviewer_name = r.reviewer.name if r.reviewer else None
        results.append(res)
    return results


@router.get("/my-credit-history", response_model=List[CreditTransactionResponse])
def get_my_credit_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns authenticated user's credit transactions ledger."""
    transactions = db.query(CreditTransaction)\
                     .filter(CreditTransaction.user_id == current_user.id)\
                     .order_by(desc(CreditTransaction.created_at))\
                     .limit(50)\
                     .all()
    return transactions


# =========================================================================
# SUBMIT PAYMENT VERIFICATION FORM
# =========================================================================

@router.post("/submit-payment", response_model=PaymentRequestResponse, status_code=status.HTTP_201_CREATED)
def submit_payment_verification(
    data: PaymentRequestSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Submits a manual payment verification form after sending money via bKash, Nagad, Rocket, or Bank.
    Initial status is set to 'pending'.
    """
    # 1. Verify Plan exists and is active
    plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == data.plan_id).first()
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="The selected subscription plan does not exist."
        )

    # 2. Verify Payment Method exists and is active
    method = db.query(PaymentMethod).filter(PaymentMethod.id == data.payment_method_id).first()
    if not method:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="The selected payment method does not exist or is inactive."
        )

    # 3. Check for duplicate pending transaction ID
    clean_trx = data.transaction_id.strip()
    existing_trx = db.query(PaymentRequest)\
                     .filter(PaymentRequest.transaction_id == clean_trx, PaymentRequest.status == "approved")\
                     .first()
    if existing_trx:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This Transaction ID has already been verified and approved."
        )

    # 4. Strictly compute verified amount from MySQL database record (never trust frontend amount)
    verified_amount = float(plan.final_price if plan.final_price is not None and plan.final_price > 0 else plan.price)

    # Save Payment Request in MySQL with verified plan price
    payment_req = PaymentRequest(
        user_id=current_user.id,
        plan_id=plan.id,
        payment_method_id=method.id,
        full_name=data.full_name.strip() if data.full_name else (current_user.name or current_user.email.split("@")[0]),
        email=data.email.strip().lower() if data.email else current_user.email,
        sender_account=data.sender_account.strip(),
        transaction_id=clean_trx,
        amount_paid=verified_amount,
        currency=plan.currency or "BDT",
        payment_date=data.payment_date.strip(),
        payment_proof=data.payment_proof,
        additional_note=data.additional_note.strip() if data.additional_note else None,
        status="pending"
    )
    db.add(payment_req)
    db.commit()
    db.refresh(payment_req)

    # 5. Log activity
    log_activity(
        db=db,
        action="PAYMENT_REQUEST_SUBMITTED",
        description=f"User '{current_user.email}' submitted payment request #{payment_req.id} for plan '{plan.name}' ({verified_amount} {payment_req.currency}) via {method.name}. TrxID: {clean_trx}",
        user_id=current_user.id
    )

    res = PaymentRequestResponse.model_validate(payment_req)
    res.plan_name = plan.name
    res.payment_method_name = method.name
    return res
