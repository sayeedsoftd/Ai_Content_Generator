from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

# =========================================================================
# SUBSCRIPTION PLAN SCHEMAS
# =========================================================================

class SubscriptionPlanBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    description: Optional[str] = None
    price: float = Field(..., ge=0)
    currency: str = Field("BDT", max_length=10)
    original_price: Optional[float] = 0.0
    discount_percentage: Optional[float] = Field(0.0, ge=0, le=100)
    final_price: float = Field(..., ge=0)
    credit_amount: int = Field(..., ge=1)
    duration_value: int = Field(..., ge=1)
    duration_unit: str = Field("days", pattern="^(days|months|years)$")
    features: str = Field("all", description="Comma-separated tool slugs or 'all'")
    is_active: bool = True
    is_promotional: bool = False

class SubscriptionPlanCreate(SubscriptionPlanBase):
    pass

class SubscriptionPlanUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    currency: Optional[str] = None
    original_price: Optional[float] = None
    discount_percentage: Optional[float] = None
    final_price: Optional[float] = None
    credit_amount: Optional[int] = None
    duration_value: Optional[int] = None
    duration_unit: Optional[str] = None
    features: Optional[str] = None
    is_active: Optional[bool] = None
    is_promotional: Optional[bool] = None

class SubscriptionPlanResponse(SubscriptionPlanBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# =========================================================================
# PAYMENT METHOD SCHEMAS
# =========================================================================

class PaymentMethodBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    type: str = Field(..., pattern="^(bkash|nagad|rocket|bank)$")
    account_number: str = Field(..., min_length=4, max_length=100)
    account_name: Optional[str] = None
    bank_name: Optional[str] = None
    branch_name: Optional[str] = None
    routing_number: Optional[str] = None
    instructions: Optional[str] = None
    is_active: bool = True

class PaymentMethodCreate(PaymentMethodBase):
    pass

class PaymentMethodUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    account_number: Optional[str] = None
    account_name: Optional[str] = None
    bank_name: Optional[str] = None
    branch_name: Optional[str] = None
    routing_number: Optional[str] = None
    instructions: Optional[str] = None
    is_active: Optional[bool] = None

class PaymentMethodResponse(PaymentMethodBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# =========================================================================
# PAYMENT REQUEST (VERIFICATION FORM) SCHEMAS
# =========================================================================

class PaymentRequestSubmit(BaseModel):
    plan_id: int
    payment_method_id: int
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    sender_account: str = Field(..., min_length=4, max_length=100, description="Phone number or bank account number paid from")
    transaction_id: str = Field(..., min_length=4, max_length=100, description="TrxID / Bank Reference Number")
    amount_paid: Optional[float] = Field(None, description="Plan price (computed and verified server-side)")
    currency: Optional[str] = "BDT"
    payment_date: str = Field(..., min_length=4, max_length=50)
    payment_proof: Optional[str] = Field(None, description="Base64 image string or proof URL")
    additional_note: Optional[str] = None

class PaymentRequestReview(BaseModel):
    action: str = Field(..., pattern="^(approve|reject)$")
    rejection_reason: Optional[str] = None

class PaymentRequestResponse(BaseModel):
    id: int
    user_id: int
    plan_id: Optional[int] = None
    payment_method_id: Optional[int] = None
    full_name: str
    email: str
    sender_account: str
    transaction_id: str
    amount_paid: float
    currency: str
    payment_date: str
    payment_proof: Optional[str] = None
    additional_note: Optional[str] = None
    status: str
    rejection_reason: Optional[str] = None
    reviewed_by: Optional[int] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    
    # Nested information
    plan_name: Optional[str] = None
    payment_method_name: Optional[str] = None
    reviewer_name: Optional[str] = None

    class Config:
        from_attributes = True


# =========================================================================
# USER SUBSCRIPTION & CREDIT SCHEMAS
# =========================================================================

class UserSubscriptionResponse(BaseModel):
    id: Optional[int] = None
    user_id: int
    plan_id: Optional[int] = None
    plan_name: Optional[str] = None
    start_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    status: str
    is_active: bool
    remaining_days: int
    allowed_tools: List[str]
    credits_remaining: int

    class Config:
        from_attributes = True

class CreditTransactionResponse(BaseModel):
    id: int
    user_id: int
    amount: int
    balance_after: Optional[int] = None
    transaction_type: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True

class CreditAdjustmentRequest(BaseModel):
    amount: int = Field(..., description="Number of credits (positive to add, negative to deduct)")
    adjustment_type: str = Field("bonus", pattern="^(bonus|promotional|manual_adjustment|free)$")
    description: str = Field(..., min_length=3, max_length=500)

class SubscriptionAdjustmentRequest(BaseModel):
    plan_id: Optional[int] = None
    extend_days: Optional[int] = Field(None, ge=1, le=3650)
    new_expiry_date: Optional[datetime] = None
    reason: str = Field(..., min_length=3, max_length=500)


# =========================================================================
# TOOL CREDIT COST & STATS SCHEMAS
# =========================================================================

class ToolCreditCostUpdate(BaseModel):
    credit_cost: int = Field(..., ge=0, le=100)
    is_active: Optional[bool] = None

class BillingStatsResponse(BaseModel):
    total_revenue: float
    pending_payments_count: int
    approved_payments_count: int
    rejected_payments_count: int
    active_subscriptions_count: int
    expired_subscriptions_count: int
    total_credits_distributed: int
    most_popular_plan: Optional[str] = None
    recent_payments: List[Dict[str, Any]]
