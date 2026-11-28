from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime
from app.core.database import Base

class ContentTemplate(Base):
    __tablename__ = "content_templates"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    slug = Column(String(100), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    description = Column(String(500), nullable=False)
    category = Column(String(100), index=True, nullable=False) # e.g. 'Marketing', 'Writing', 'Social Media', 'Business'
    icon = Column(String(50), default="FileText")
    
    prompt_template = Column(Text, nullable=False)
    default_tone = Column(String(50), default="professional")
    
    is_premium = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    credit_cost = Column(Integer, default=1, nullable=False) # Configurable credit cost per AI tool
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
