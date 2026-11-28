from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class PaymentMethod(Base):
    """Admin-configured payment gateways and manual accounts."""
    __tablename__ = "payment_methods"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(100), nullable=False) # e.g. 'bKash Personal', 'Nagad Personal', 'Rocket', 'Dutch-Bangla Bank'
    type = Column(String(50), nullable=False, index=True) # 'bkash', 'nagad', 'rocket', 'bank'
    
    # Account Information
    account_number = Column(String(100), nullable=False) # Phone number or bank account number
    account_name = Column(String(150), nullable=True) # Account holder name (especially for bank)
    bank_name = Column(String(150), nullable=True) # For Bank transfer
    branch_name = Column(String(150), nullable=True) # For Bank transfer
    routing_number = Column(String(50), nullable=True)
    
    instructions = Column(Text, nullable=True) # Step-by-step payment instructions for user
    is_active = Column(Boolean, default=True, index=True)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    payment_requests = relationship("PaymentRequest", back_populates="payment_method")


class PaymentRequest(Base):
    """User submitted verification requests for manual payments."""
    __tablename__ = "payment_requests"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_id = Column(Integer, ForeignKey("subscription_plans.id", ondelete="SET NULL"), nullable=True, index=True)
    payment_method_id = Column(Integer, ForeignKey("payment_methods.id", ondelete="SET NULL"), nullable=True, index=True)

    # Verification Form Submission Data
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False)
    sender_account = Column(String(100), nullable=False) # Phone number or account paid from
    transaction_id = Column(String(100), nullable=False, index=True) # TrxID, Reference
    amount_paid = Column(Float, nullable=False)
    currency = Column(String(10), default="BDT")
    payment_date = Column(String(50), nullable=False) # Date/time when user sent the money
    
    # Proof and notes
    payment_proof = Column(Text, nullable=True) # Base64 encoded screenshot or image URL
    additional_note = Column(Text, nullable=True)
    
    # Review status
    status = Column(String(50), default="pending", index=True) # 'pending', 'approved', 'rejected'
    rejection_reason = Column(Text, nullable=True)
    reviewed_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="payment_requests")
    plan = relationship("SubscriptionPlan", back_populates="payment_requests")
    payment_method = relationship("PaymentMethod", back_populates="payment_requests")
    reviewer = relationship("User", foreign_keys=[reviewed_by])
