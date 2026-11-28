from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class CreditTransaction(Base):
    """Immutable ledger of all credit balance movements."""
    __tablename__ = "credit_transactions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    amount = Column(Integer, nullable=False) # Positive (add credits) or Negative (deduct credits)
    balance_after = Column(Integer, nullable=True)
    
    transaction_type = Column(String(50), nullable=False, index=True) 
    # 'subscription', 'bonus', 'promotional', 'manual_adjustment', 'generation', 'refund'
    
    description = Column(String(500), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    user = relationship("User", backref="credit_transactions")
