from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    # Requested database fields
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(150), nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=True) # Nullable for OAuth users
    google_id = Column(String(255), unique=True, nullable=True, index=True)
    profile_image = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # SaaS Application Fields
    role = Column(String(50), default="user") # 'user', 'admin'
    status = Column(String(20), default="active") # 'active', 'blocked'
    tier = Column(String(50), default="free") # 'free', 'pro', 'enterprise'
    credits = Column(Integer, default=50) # Initial free generation credits
    is_active = Column(Boolean, default=True)

    # Preferences & Session Versioning
    default_language = Column(String(50), default="English") # 'English', 'Bangla'
    default_tone = Column(String(50), default="Professional")
    theme_preference = Column(String(50), default="dark") # 'dark', 'light', 'system'
    token_version = Column(Integer, default=1)

    # Relationships
    contents = relationship("GeneratedContent", back_populates="user", cascade="all, delete-orphan")
    favorites = relationship("FavoriteContent", back_populates="user", cascade="all, delete-orphan")

    @property
    def full_name(self) -> str:
        return self.name or (self.email.split("@")[0].capitalize() if self.email else "User")

    @property
    def avatar_url(self) -> str:
        return self.profile_image or ""
