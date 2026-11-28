from datetime import datetime, timezone, timedelta
from typing import Optional, Tuple, List
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models.user import User
from app.models.subscription import SubscriptionPlan, UserSubscription, PlanFeature
from app.models.credit_transaction import CreditTransaction
from app.models.template import ContentTemplate
from app.services.activity_service import log_activity

def calculate_duration_delta(duration_value: int, duration_unit: str) -> timedelta:
    """Converts duration value and unit into a Python timedelta."""
    unit = duration_unit.lower()
    if unit in ("day", "days"):
        return timedelta(days=duration_value)
    elif unit in ("month", "months"):
        return timedelta(days=duration_value * 30)
    elif unit in ("year", "years"):
        return timedelta(days=duration_value * 365)
    return timedelta(days=duration_value)


def get_user_active_subscription(db: Session, user_id: int) -> Optional[UserSubscription]:
    """
    Retrieves the current active subscription for a user.
    If the subscription has expired, it automatically updates the status to 'expired'.
    """
    sub = db.query(UserSubscription)\
            .filter(UserSubscription.user_id == user_id, UserSubscription.status == "active")\
            .order_by(desc(UserSubscription.expiry_date))\
            .first()

    if not sub:
        return None

    now = datetime.now(timezone.utc)
    exp = sub.expiry_date
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)

    if exp <= now:
        sub.status = "expired"
        db.commit()
        db.refresh(sub)
        return None

    return sub


def log_credit_transaction(
    db: Session,
    user_id: int,
    amount: int,
    transaction_type: str,
    description: str,
    balance_after: Optional[int] = None
) -> CreditTransaction:
    """Records an immutable credit movement entry."""
    tx = CreditTransaction(
        user_id=user_id,
        amount=amount,
        balance_after=balance_after,
        transaction_type=transaction_type,
        description=description
    )
    db.add(tx)
    db.commit()
    return tx


def apply_subscription_to_user(
    db: Session,
    user: User,
    plan: SubscriptionPlan,
    admin_id: Optional[int] = None,
    note: Optional[str] = None
) -> UserSubscription:
    """
    Applies or stacks a subscription plan for a user:
    - If user has an active non-expired subscription, adds new duration on top of existing expiry date.
    - If user has no active subscription or expired, sets start_date = now and expiry = now + delta.
    - Adds credits according to plan.credit_amount (unless admin).
    - Logs CreditTransaction and ActivityLog.
    """
    now = datetime.now(timezone.utc)
    delta = calculate_duration_delta(plan.duration_value, plan.duration_unit)

    # Check for existing active subscription to stack
    existing_sub = get_user_active_subscription(db, user.id)
    if existing_sub and existing_sub.expiry_date:
        exp = existing_sub.expiry_date
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp > now:
            start_date = existing_sub.start_date
            new_expiry = exp + delta
            existing_sub.expiry_date = new_expiry
            existing_sub.plan_id = plan.id
            existing_sub.status = "active"
            db.commit()
            db.refresh(existing_sub)
            active_sub = existing_sub
        else:
            active_sub = UserSubscription(
                user_id=user.id,
                plan_id=plan.id,
                start_date=now,
                expiry_date=now + delta,
                status="active"
            )
            db.add(active_sub)
            db.commit()
            db.refresh(active_sub)
    else:
        active_sub = UserSubscription(
            user_id=user.id,
            plan_id=plan.id,
            start_date=now,
            expiry_date=now + delta,
            status="active"
        )
        db.add(active_sub)
        db.commit()
        db.refresh(active_sub)

    # Add credits to user (admin users keep unlimited credits)
    if user.role != "admin":
        user.credits += plan.credit_amount
        user.tier = plan.name.lower()
        db.commit()
        db.refresh(user)

        log_credit_transaction(
            db=db,
            user_id=user.id,
            amount=plan.credit_amount,
            transaction_type="subscription",
            description=f"Subscription activated: {plan.name} (+{plan.credit_amount} credits)",
            balance_after=user.credits
        )

    log_activity(
        db=db,
        action="SUBSCRIPTION_ACTIVATED",
        description=f"Plan '{plan.name}' activated for user '{user.email}'. Expiry: {active_sub.expiry_date.strftime('%Y-%m-%d')}. {note or ''}",
        user_id=user.id,
        admin_id=admin_id
    )

    return active_sub


def check_tool_access_and_credits(
    db: Session,
    user: User,
    tool_slug: str
) -> Tuple[bool, str, int]:
    """
    Validates whether the user can generate content using the requested tool:
    1. Returns (allowed: bool, reason: str, credit_cost: int)
    2. Admin users always bypass all restrictions.
    3. Verifies tool is enabled in ContentTemplate.
    4. Verifies tool is allowed under user's active subscription (if plan restricts tools).
    5. Verifies user has sufficient credits for the tool's credit_cost.
    """
    # 1. Fetch tool definition
    tool = db.query(ContentTemplate).filter(ContentTemplate.slug == tool_slug).first()
    credit_cost = tool.credit_cost if tool and tool.credit_cost is not None else 1

    # 2. Admin users have complete bypass
    if user.role == "admin":
        return True, "Administrator unlimited access", credit_cost

    # 3. Check if tool is globally active
    if tool and not tool.is_active:
        return False, f"The '{tool.name}' tool is temporarily disabled by administrator.", credit_cost

    # 4. Check active subscription and feature access
    active_sub = get_user_active_subscription(db, user.id)
    if active_sub and active_sub.plan:
        allowed_features = active_sub.plan.features.strip().lower()
        if allowed_features != "all":
            allowed_list = [f.strip().lower() for f in allowed_features.split(",") if f.strip()]
            if tool_slug.lower() not in allowed_list:
                return False, f"The '{tool.name if tool else tool_slug}' tool is not included in your '{active_sub.plan.name}' subscription. Please upgrade your plan.", credit_cost
    else:
        # User has no active subscription (free trial / pay-as-you-go)
        # Check if the tool is premium
        if tool and tool.is_premium:
            return False, f"The '{tool.name}' tool is a Pro feature and requires an active subscription.", credit_cost

    # 5. Check credit balance against tool's credit cost
    if user.credits < credit_cost:
        return False, f"Insufficient credits. This tool requires {credit_cost} credit{'s' if credit_cost > 1 else ''}, but you currently have {user.credits}.", credit_cost

    return True, "Authorized", credit_cost
