"""
Core AI Module - Re-exports Gemini AI Service for backward compatibility.
Full implementation lives in app.services.ai_service and app.services.prompt_templates.
"""
from app.services.ai_service import ai_service, GeminiAIService, AIServiceResponse
from app.services.prompt_templates import get_prompt_for_feature

# Backward-compatible alias
GeminiService = GeminiAIService
gemini_client = ai_service

__all__ = [
    "GeminiService",
    "gemini_client",
    "ai_service",
    "AIServiceResponse",
    "get_prompt_for_feature"
]
