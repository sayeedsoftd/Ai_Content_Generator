"""Services module for OmniGen AI."""
from app.services.ai_service import ai_service, GeminiAIService, AIServiceResponse
from app.services.prompt_templates import get_prompt_for_feature, PROMPT_BUILDERS

__all__ = [
    "ai_service",
    "GeminiAIService",
    "AIServiceResponse",
    "get_prompt_for_feature",
    "PROMPT_BUILDERS"
]
