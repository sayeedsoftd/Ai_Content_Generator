from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base

class GeneratedContent(Base):
    __tablename__ = "generated_contents"

    # Primary fields as required
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    tool_type = Column(String(100), index=True, nullable=False)
    title = Column(String(255), nullable=False)
    input_data = Column(Text, nullable=True)
    generated_content = Column(Text, nullable=False)
    language = Column(String(50), default="English", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Additional SaaS operational metadata
    word_count = Column(Integer, default=0)
    tone = Column(String(50), nullable=True)
    target_audience = Column(String(150), nullable=True)
    is_favorite = Column(Boolean, default=False, index=True)

    # Relationships
    user = relationship("User", back_populates="contents")
    favorites = relationship("FavoriteContent", back_populates="content", cascade="all, delete-orphan")

    # Seamless backward-compatibility aliases
    @property
    def content_type(self) -> str:
        return self.tool_type

    @content_type.setter
    def content_type(self, value: str):
        self.tool_type = value

    @property
    def generated_text(self) -> str:
        return self.generated_content

    @generated_text.setter
    def generated_text(self, value: str):
        self.generated_content = value

    @property
    def prompt(self) -> str:
        return self.input_data or ""

    @prompt.setter
    def prompt(self, value: str):
        self.input_data = value


class FavoriteContent(Base):
    __tablename__ = "favorite_contents"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    content_id = Column(Integer, ForeignKey("generated_contents.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    __table_args__ = (
        UniqueConstraint("user_id", "content_id", name="uq_user_content_favorite"),
    )

    user = relationship("User", back_populates="favorites")
    content = relationship("GeneratedContent", back_populates="favorites")
