"""
Custom Exception Hierarchy for Google Gemini AI Integration.
Provides fine-grained classification for rate limits, authentication, safety, and server errors.
"""
from typing import Optional, Dict, Any

class GeminiAIException(Exception):
    """Base exception for all Gemini AI related operations."""
    def __init__(
        self,
        message: str,
        error_code: str = "GEMINI_ERROR",
        status_code: int = 500,
        details: Optional[Dict[str, Any]] = None,
        retry_after: Optional[float] = None
    ):
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        self.details = details or {}
        self.retry_after = retry_after

    def to_dict(self) -> Dict[str, Any]:
        result = {
            "status": "error",
            "detail": self.message,
            "error_code": self.error_code,
            "message": self.message,
            "details": self.details
        }
        if self.retry_after is not None:
            result["retry_after_seconds"] = self.retry_after
        return result


class GeminiConfigurationError(GeminiAIException):
    """Raised when the Gemini API key is missing or invalid."""
    def __init__(self, message: str = "Gemini API key is not configured. Please set GEMINI_API_KEY in backend/.env"):
        super().__init__(
            message=message,
            error_code="GEMINI_NOT_CONFIGURED",
            status_code=500
        )


class GeminiAuthenticationError(GeminiAIException):
    """Raised when the Gemini API key is rejected or unauthorized (HTTP 401/403)."""
    def __init__(self, message: str = "Gemini API authentication failed. Please verify your GEMINI_API_KEY."):
        super().__init__(
            message=message,
            error_code="GEMINI_AUTH_FAILED",
            status_code=401
        )


class GeminiRateLimitError(GeminiAIException):
    """Raised when hitting Gemini API requests-per-minute or quota limits (HTTP 429)."""
    def __init__(
        self,
        message: str = "Gemini API rate limit reached. Please wait a moment before retrying.",
        retry_after: Optional[float] = 5.0
    ):
        super().__init__(
            message=message,
            error_code="GEMINI_RATE_LIMIT",
            status_code=429,
            retry_after=retry_after
        )


class GeminiQuotaExceededError(GeminiAIException):
    """Raised when the account or project quota is completely exhausted."""
    def __init__(self, message: str = "Gemini API monthly or daily quota exhausted for this API key."):
        super().__init__(
            message=message,
            error_code="GEMINI_QUOTA_EXCEEDED",
            status_code=429
        )


class GeminiContentSafetyError(GeminiAIException):
    """Raised when prompt or response is blocked by Gemini safety filters."""
    def __init__(
        self,
        message: str = "Content generation was blocked by Gemini safety filters.",
        details: Optional[Dict[str, Any]] = None
    ):
        super().__init__(
            message=message,
            error_code="GEMINI_SAFETY_BLOCKED",
            status_code=400,
            details=details
        )


class GeminiInvalidInputError(GeminiAIException):
    """Raised when the input prompt or parameters are invalid or empty."""
    def __init__(self, message: str = "Invalid generation input. Please provide required fields."):
        super().__init__(
            message=message,
            error_code="GEMINI_INVALID_INPUT",
            status_code=400
        )


class GeminiTimeoutError(GeminiAIException):
    """Raised when Gemini generation request times out."""
    def __init__(self, message: str = "Gemini API request timed out. Please try again."):
        super().__init__(
            message=message,
            error_code="GEMINI_TIMEOUT",
            status_code=504
        )


class GeminiServiceUnavailableError(GeminiAIException):
    """Raised when Gemini servers are temporarily overloaded or down (HTTP 503)."""
    def __init__(
        self,
        message: str = "Gemini AI service is temporarily unavailable. Please retry shortly.",
        retry_after: Optional[float] = 3.0
    ):
        super().__init__(
            message=message,
            error_code="GEMINI_SERVICE_UNAVAILABLE",
            status_code=503,
            retry_after=retry_after
        )


class GeminiLocationUnsupportedError(GeminiAIException):
    """Raised when Google Gemini API blocks requests from the server's cloud region (HTTP 400 FAILED_PRECONDITION)."""
    def __init__(
        self,
        message: str = (
            "Google Gemini API rejected this request because the backend server's region/IP is not supported "
            "for Free Tier usage. Deploy the backend in a supported US region (e.g., Oregon or Ohio on Render) "
            "or configure GEMINI_BASE_URL with a supported API gateway."
        )
    ):
        super().__init__(
            message=message,
            error_code="GEMINI_LOCATION_UNSUPPORTED",
            status_code=400
        )
