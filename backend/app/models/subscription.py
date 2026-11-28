from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class SubscriptionPlan(Base):
    __tablename__ = "subscription_plans"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    
    # Pricing & Currency
    price = Column(Float, nullable=False, default=0.0)
    currency = Column(String(10), default="BDT") # 'BDT', 'USD'
    original_price = Column(Float, nullable=True, default=0.0)
    discount_percentage = Column(Float, default=0.0)
    final_price = Column(Float, nullable=False, default=0.0)
    
    # Credits & Duration
    credit_amount = Column(Integer, nullable=False, default=100)
    duration_value = Column(Integer, nullable=False, default=30)
    duration_unit = Column(String(20), default="days") # 'days', 'months', 'years'
    
    # Features & Availability
    # Stored as comma-separated or JSON string of tool slugs (e.g. 'all' or 'blog-generator,email-generator')
    features = Column(Text, default="all")
    is_active = Column(Boolean, default=True, index=True)
    is_promotional = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    subscriptions = relationship("UserSubscription", back_populates="plan", cascade="all, delete-orphan")
    payment_requests = relationship("PaymentRequest", back_populates="plan")
    plan_features = relationship("PlanFeature", back_populates="plan", cascade="all, delete-orphan")


class PlanFeature(Base):
    """Explicit mapping of which AI tools are included in a plan."""
    __tablename__ = "plan_features"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    plan_id = Column(Integer, ForeignKey("subscription_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    tool_slug = Column(String(100), nullable=False, index=True)

    plan = relationship("SubscriptionPlan", back_populates="plan_features")


class UserSubscription(Base):
    """User active or historical subscriptions."""
    __tablename__ = "user_subscriptions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_id = Column(Integer, ForeignKey("subscription_plans.id", ondelete="SET NULL"), nullable=True, index=True)
    
    start_date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    expiry_date = Column(DateTime, nullable=False, index=True)
    status = Column(String(50), default="active", index=True) # 'active', 'expired', 'cancelled'
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationships
    user = relationship("User", backref="subscriptions")
    plan = relationship("SubscriptionPlan", back_populates="subscriptions")

    @property
    def is_currently_active(self) -> bool:
        if self.status != "active":
            return False
        now = datetime.now(timezone.utc)
        exp = self.expiry_date
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        return exp > now
