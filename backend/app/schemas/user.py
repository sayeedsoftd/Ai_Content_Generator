from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field

class UserBase(BaseModel):
    email: EmailStr
    name: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=100, description="Password with minimum 6 characters")

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class GoogleAuthRequest(BaseModel):
    credential: Optional[str] = Field(None, description="Verified Google ID Token from Google Identity Services")
    access_token: Optional[str] = Field(None, description="Verified Google OAuth 2.0 Access Token")

class UserUpdate(BaseModel):
    name: Optional[str] = None
    profile_image: Optional[str] = None
    default_language: Optional[str] = None
    default_tone: Optional[str] = None
    theme_preference: Optional[str] = None

class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1, description="Current account password")
    new_password: str = Field(..., min_length=6, max_length=100, description="New password (min 6 characters)")

class AccountDeleteRequest(BaseModel):
    password: Optional[str] = Field(None, description="Password confirmation for credential users")
    confirm_text: str = Field(..., description="Must type 'DELETE' to confirm account deletion")

class UserResponse(BaseModel):
    id: int
    name: Optional[str] = None
    email: EmailStr
    google_id: Optional[str] = None
    profile_image: Optional[str] = None
    role: str = "user"
    tier: str = "free"
    credits: int = 50
    is_active: bool = True
    default_language: str = "English"
    default_tone: str = "Professional"
    theme_preference: str = "dark"
    created_at: datetime
    updated_at: Optional[datetime] = None

    # Compatibility getters
    @property
    def full_name(self) -> str:
        return self.name or (self.email.split("@")[0].capitalize() if self.email else "User")

    @property
    def avatar_url(self) -> Optional[str]:
        return self.profile_image

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    email: Optional[str] = None
    exp: Optional[int] = None
    ver: Optional[int] = None
