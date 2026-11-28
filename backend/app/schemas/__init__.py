from app.schemas.common import ApiResponse, PaginatedResponse, HealthResponse
from app.schemas.user import UserCreate, UserLogin, UserResponse, UserUpdate, Token, GoogleAuthRequest
from app.schemas.content import ContentGenerateRequest, ContentResponse, ContentUpdate
from app.schemas.template import TemplateResponse

__all__ = [
    "ApiResponse",
    "PaginatedResponse",
    "HealthResponse",
    "UserCreate",
    "UserLogin",
    "UserResponse",
    "UserUpdate",
    "Token",
    "GoogleAuthRequest",
    "ContentGenerateRequest",
    "ContentResponse",
    "ContentUpdate",
    "TemplateResponse",
]
