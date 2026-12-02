"""
Enterprise Google Gemini AI Service for OmniGen AI Backend.

Features:
- Official Google GenAI SDK (`google.genai`) integration with legacy fallback
- Secure server-side API key handling via environment variables (never exposed to client)
- Configurable Gemini Pro model selection via settings/env
- Automated retry mechanism with exponential backoff and jitter for transient errors (429, 503)
- Fine-grained exception mapping (RateLimit, QuotaExhausted, AuthError, SafetyBlocked)
- Structured API responses with word count, tokens, finish reasons, and metadata
- Native bilingual support for English and Bangla
"""
import asyncio
import logging
import random
import time
from typing import Optional, Dict, Any, Tuple
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.exceptions import (
    GeminiAIException,
    GeminiConfigurationError,
    GeminiAuthenticationError,
    GeminiRateLimitError,
    GeminiQuotaExceededError,
    GeminiContentSafetyError,
    GeminiInvalidInputError,
    GeminiTimeoutError,
    GeminiServiceUnavailableError,
    GeminiLocationUnsupportedError,
)
from app.services.prompt_templates import get_prompt_for_feature

logger = logging.getLogger(__name__)


class AIServiceResponse(BaseModel):
    """Structured response model for all AI generations."""
    content: str = Field(..., description="The generated Markdown text output")
    word_count: int = Field(..., description="Calculated word count")
    character_count: int = Field(..., description="Character count")
    model: str = Field(..., description="The Gemini model used")
    language: str = Field(..., description="Target language (English or Bangla)")
    finish_reason: Optional[str] = Field("STOP", description="Completion finish reason")
    prompt_tokens: Optional[int] = Field(None, description="Input tokens used")
    candidates_tokens: Optional[int] = Field(None, description="Output tokens generated")
    total_tokens: Optional[int] = Field(None, description="Total tokens used")
    latency_ms: Optional[float] = Field(None, description="Execution time in milliseconds")
    status: str = Field("success", description="Generation status")


class GeminiAIService:
    """
    Reusable, production-grade Gemini AI Service with resilient connection,
    retry logic, structured error handling, and model failover support.
    """

    def __init__(self):
        self._is_configured: bool = False
        self._client: Any = None
        self._legacy_model: Any = None
        self._use_new_sdk: bool = True
        self._active_model: str = settings.GEMINI_MODEL
        self._configure()

    def _configure(self) -> None:
        """Configures the official Google GenAI SDK client securely from settings."""
        api_key = (settings.GEMINI_API_KEY or "").strip()
        
        # Guard against unconfigured or dummy placeholder keys
        if not api_key or api_key in ["your_gemini_api_key_here", "dummy_key", ""]:
            self._is_configured = False
            self._client = None
            logger.warning("Gemini AI API Key is not set or using placeholder.")
            return

        try:
            # Modern official google-genai SDK
            try:
                from google import genai
                client_kwargs: Dict[str, Any] = {"api_key": api_key}
                base_url = (settings.GEMINI_BASE_URL or "").strip()
                if base_url:
                    client_kwargs["http_options"] = {"base_url": base_url}
                    logger.info(f"Using custom Gemini base_url: {base_url}")
                self._client = genai.Client(**client_kwargs)
                self._use_new_sdk = True
                self._is_configured = True
                self._active_model = settings.GEMINI_MODEL
                logger.info(f"GeminiAIService configured with google.genai SDK (Model: {self._active_model})")
            except ImportError:
                # Legacy fallback if needed
                import google.generativeai as legacy_genai
                legacy_genai.configure(api_key=api_key)
                self._legacy_model = legacy_genai.GenerativeModel(settings.GEMINI_MODEL)
                self._use_new_sdk = False
                self._is_configured = True
                self._active_model = settings.GEMINI_MODEL
                logger.info(f"GeminiAIService configured with legacy google.generativeai (Model: {self._active_model})")
        except Exception as e:
            logger.error(f"Failed to initialize Google Gemini client: {e}")
            self._is_configured = False
            self._client = None

    @property
    def is_configured(self) -> bool:
        """Check if Gemini service is configured with a valid API key."""
        if not self._is_configured or (self._client is None and self._legacy_model is None):
            self._configure()
        return self._is_configured

    @property
    def current_model(self) -> str:
        """Returns the active Gemini model identifier."""
        return self._active_model

    def check_health(self) -> Dict[str, Any]:
        """Returns configuration status and health details without burning heavy tokens."""
        return {
            "configured": self.is_configured,
            "sdk": "google.genai" if self._use_new_sdk else "google.generativeai",
            "model": self._active_model,
            "fallback_model": settings.GEMINI_FALLBACK_MODEL,
            "max_retries": settings.GEMINI_MAX_RETRIES,
            "timeout_seconds": settings.GEMINI_TIMEOUT_SECONDS
        }

    async def generate(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        model: Optional[str] = None,
        temperature: Optional[float] = None,
        max_output_tokens: Optional[int] = None,
        language: str = "English",
        allow_fallback: bool = True
    ) -> AIServiceResponse:
        """
        Executes an asynchronous generation request against Gemini API with retry logic,
        rate-limit handling, and error mapping.
        """
        if not self.is_configured:
            raise GeminiConfigurationError(
                "Gemini API key is not configured. Please set a valid GEMINI_API_KEY in backend/.env"
            )

        if not prompt or not prompt.strip():
            raise GeminiInvalidInputError("Prompt cannot be empty.")

        target_model = model or self._active_model
        temp = temperature if temperature is not None else settings.GEMINI_TEMPERATURE
        max_tokens = max_output_tokens or settings.GEMINI_MAX_OUTPUT_TOKENS
        max_retries = max(1, settings.GEMINI_MAX_RETRIES)
        base_delay = settings.GEMINI_RETRY_DELAY_SECONDS

        last_exception: Optional[Exception] = None
        start_time = time.perf_counter()

        for attempt in range(1, max_retries + 1):
            try:
                logger.debug(f"Gemini generation attempt {attempt}/{max_retries} with model {target_model}")
                raw_result = await self._execute_sdk_call(
                    prompt=prompt,
                    system_instruction=system_instruction,
                    model=target_model,
                    temperature=temp,
                    max_output_tokens=max_tokens
                )
                
                elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
                raw_result.latency_ms = elapsed_ms
                raw_result.language = language
                return raw_result

            except (GeminiRateLimitError, GeminiServiceUnavailableError, GeminiTimeoutError) as transient_err:
                last_exception = transient_err
                # If 503 Service Unavailable / Model overloaded occurs and fallback model is configured, failover immediately
                if (
                    isinstance(transient_err, GeminiServiceUnavailableError)
                    and allow_fallback
                    and target_model != settings.GEMINI_FALLBACK_MODEL
                    and settings.GEMINI_FALLBACK_MODEL
                ):
                    logger.warning(
                        f"Model {target_model} is temporarily unavailable/overloaded (503). "
                        f"Immediate failover to fallback model: {settings.GEMINI_FALLBACK_MODEL}"
                    )
                    return await self.generate(
                        prompt=prompt,
                        system_instruction=system_instruction,
                        model=settings.GEMINI_FALLBACK_MODEL,
                        temperature=temp,
                        max_output_tokens=max_tokens,
                        language=language,
                        allow_fallback=False
                    )

                if attempt < max_retries:
                    # Exponential backoff with random jitter: (base * 2^attempt) + jitter
                    jitter = random.uniform(0.1, 0.6)
                    sleep_time = (base_delay * (2 ** (attempt - 1))) + jitter
                    if hasattr(transient_err, "retry_after") and transient_err.retry_after and transient_err.retry_after <= 10:
                        sleep_time = max(sleep_time, transient_err.retry_after + 0.5)

                    logger.warning(
                        f"Transient Gemini error ({transient_err.error_code}): {transient_err.message}. "
                        f"Retrying attempt {attempt + 1}/{max_retries} in {sleep_time:.2f}s..."
                    )
                    await asyncio.sleep(sleep_time)
                else:
                    # If primary model failed all retries, optionally try fallback model once
                    if allow_fallback and target_model != settings.GEMINI_FALLBACK_MODEL and settings.GEMINI_FALLBACK_MODEL:
                        logger.warning(
                            f"Primary model {target_model} exhausted retries. Attempting fallback model: {settings.GEMINI_FALLBACK_MODEL}"
                        )
                        return await self.generate(
                            prompt=prompt,
                            system_instruction=system_instruction,
                            model=settings.GEMINI_FALLBACK_MODEL,
                            temperature=temp,
                            max_output_tokens=max_tokens,
                            language=language,
                            allow_fallback=False
                        )
                    raise transient_err

            except GeminiAIException:
                # Non-transient Gemini errors (e.g., Auth, Safety, Invalid Input) do not retry
                raise

            except Exception as unexpected_err:
                # Map unknown errors to appropriate GeminiAIException
                mapped_err = self._map_unknown_exception(unexpected_err)
                if isinstance(mapped_err, (GeminiRateLimitError, GeminiServiceUnavailableError)) and attempt < max_retries:
                    sleep_time = (base_delay * (2 ** (attempt - 1))) + random.uniform(0.1, 0.5)
                    logger.warning(f"Retrying after error: {mapped_err.message} in {sleep_time:.2f}s")
                    await asyncio.sleep(sleep_time)
                    last_exception = mapped_err
                else:
                    raise mapped_err

        if last_exception:
            raise last_exception
        raise GeminiAIException("Generation failed after maximum retries.")

    async def _execute_sdk_call(
        self,
        prompt: str,
        system_instruction: Optional[str],
        model: str,
        temperature: float,
        max_output_tokens: int
    ) -> AIServiceResponse:
        """Executes the low-level SDK call with timeout enforcement."""
        timeout_sec = settings.GEMINI_TIMEOUT_SECONDS

        if self._use_new_sdk and self._client:
            # Modern official google.genai SDK
            from google.genai import types

            config_args = {
                "temperature": temperature,
                "top_p": settings.GEMINI_TOP_P,
                "max_output_tokens": max_output_tokens,
            }
            if system_instruction:
                config_args["system_instruction"] = system_instruction

            config = types.GenerateContentConfig(**config_args)

            try:
                # Offload blocking synchronous SDK call to asyncio executor
                loop = asyncio.get_running_loop()
                response = await asyncio.wait_for(
                    loop.run_in_executor(
                        None,
                        lambda: self._client.models.generate_content(
                            model=model,
                            contents=prompt,
                            config=config
                        )
                    ),
                    timeout=timeout_sec
                )

                text_content = ""
                if hasattr(response, "text") and response.text:
                    text_content = response.text
                elif hasattr(response, "candidates") and response.candidates:
                    parts = []
                    for cand in response.candidates:
                        if hasattr(cand, "content") and hasattr(cand.content, "parts"):
                            for part in cand.content.parts:
                                if hasattr(part, "text") and part.text:
                                    parts.append(part.text)
                    text_content = "".join(parts)
                
                # Check for safety finish reason
                finish_reason = "STOP"
                if hasattr(response, "candidates") and response.candidates:
                    candidate = response.candidates[0]
                    if hasattr(candidate, "finish_reason"):
                        finish_reason = str(candidate.finish_reason)
                        if "SAFETY" in finish_reason:
                            raise GeminiContentSafetyError("Content generation was blocked by safety filters.")

                # Token usage metadata if available
                prompt_tok = None
                cand_tok = None
                tot_tok = None
                if hasattr(response, "usage_metadata") and response.usage_metadata:
                    prompt_tok = getattr(response.usage_metadata, "prompt_token_count", None)
                    cand_tok = getattr(response.usage_metadata, "candidates_token_count", None)
                    tot_tok = getattr(response.usage_metadata, "total_token_count", None)

                return AIServiceResponse(
                    content=text_content,
                    word_count=len(text_content.split()),
                    character_count=len(text_content),
                    model=model,
                    language="English",
                    finish_reason=finish_reason,
                    prompt_tokens=prompt_tok,
                    candidates_tokens=cand_tok,
                    total_tokens=tot_tok,
                    status="success"
                )

            except asyncio.TimeoutError:
                raise GeminiTimeoutError(f"Gemini API timed out after {timeout_sec} seconds.")
            except Exception as e:
                raise self._map_unknown_exception(e)

        else:
            # Legacy google.generativeai fallback
            import google.generativeai as legacy_genai

            full_prompt = prompt
            if system_instruction:
                full_prompt = f"System Instruction: {system_instruction}\n\nTask: {prompt}"

            try:
                loop = asyncio.get_running_loop()
                model_instance = legacy_genai.GenerativeModel(model)
                gen_config = legacy_genai.types.GenerationConfig(
                    temperature=temperature,
                    top_p=settings.GEMINI_TOP_P,
                    max_output_tokens=max_output_tokens
                )

                response = await asyncio.wait_for(
                    loop.run_in_executor(
                        None,
                        lambda: model_instance.generate_content(
                            full_prompt,
                            generation_config=gen_config
                        )
                    ),
                    timeout=timeout_sec
                )

                text_content = ""
                if hasattr(response, "text") and response.text:
                    text_content = response.text
                elif hasattr(response, "candidates") and response.candidates:
                    parts = []
                    for cand in response.candidates:
                        if hasattr(cand, "content") and hasattr(cand.content, "parts"):
                            for part in cand.content.parts:
                                if hasattr(part, "text") and part.text:
                                    parts.append(part.text)
                    text_content = "".join(parts)
                return AIServiceResponse(
                    content=text_content,
                    word_count=len(text_content.split()),
                    character_count=len(text_content),
                    model=model,
                    language="English",
                    finish_reason="STOP",
                    status="success"
                )
            except asyncio.TimeoutError:
                raise GeminiTimeoutError(f"Gemini API request timed out after {timeout_sec} seconds.")
            except Exception as e:
                raise self._map_unknown_exception(e)

    def _map_unknown_exception(self, exc: Exception) -> GeminiAIException:
        """Maps Google SDK errors and generic exceptions to structured GeminiAIException types."""
        err_str = str(exc).lower()

        # Check for google.genai.errors.APIError or HTTP status codes
        code = getattr(exc, "code", None) or getattr(exc, "status_code", None)

        if code == 429 or "resource_exhausted" in err_str or "quota" in err_str or "rate limit" in err_str or "429" in err_str:
            import re
            match = re.search(r"retry in (\d+(?:\.\d+)?)s", str(exc), re.IGNORECASE)
            wait_sec = float(match.group(1)) if match else 5.0

            if "quota" in err_str and "exhausted" in err_str and not match:
                return GeminiQuotaExceededError("Monthly or daily Gemini API quota has been exhausted.")
            return GeminiRateLimitError(
                message=f"Gemini API rate limit exceeded. Please retry in {int(wait_sec)} seconds." if match else "Gemini API rate limit exceeded. Please wait a moment and try again.",
                retry_after=wait_sec
            )

        if "user location is not supported" in err_str or "location is not supported" in err_str or "failed_precondition" in err_str:
            logger.error(f"Gemini Location/Precondition Error: {exc}")
            if settings.APP_ENV.lower() == "development" or settings.APP_DEBUG:
                return GeminiLocationUnsupportedError(
                    "Gemini API rejected the request: Server location is not supported (400 FAILED_PRECONDITION). "
                    "If hosted on Render in Frankfurt/EU or Singapore, redeploy the backend in Oregon (US West) or Ohio (US East), "
                    "or set GEMINI_BASE_URL to a supported gateway."
                )
            return GeminiLocationUnsupportedError(
                "AI service is currently unavailable from this server region. Please contact the administrator to host the backend in a supported region (e.g., US Oregon/Ohio)."
            )

        if code in [401, 403] or "unauthenticated" in err_str or "api_key_invalid" in err_str or "permission_denied" in err_str or "api key not valid" in err_str:
            return GeminiAuthenticationError("Gemini API key is invalid or unauthorized. Please verify your GEMINI_API_KEY.")

        if "safety" in err_str or "blocked" in err_str or "harm" in err_str:
            return GeminiContentSafetyError("Generation was blocked by Gemini safety guidelines.")

        if code in [500, 502, 503, 504] or "unavailable" in err_str or "overloaded" in err_str or "server error" in err_str:
            return GeminiServiceUnavailableError("Google Gemini AI service is temporarily unavailable or overloaded.")

        if "timeout" in err_str or "timed out" in err_str:
            return GeminiTimeoutError("Gemini API request timed out.")

        logger.error(f"Unmapped Gemini error: {type(exc).__name__}: {exc}")
        return GeminiAIException(f"AI Generation Error: {str(exc)}")

    async def generate_content(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.7,
        max_output_tokens: int = 4096,
        model: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Backward-compatible method returning dict with 'content', 'word_count', 'model', and 'status'.
        """
        res = await self.generate(
            prompt=prompt,
            system_instruction=system_instruction,
            temperature=temperature,
            max_output_tokens=max_output_tokens,
            model=model
        )
        return {
            "content": res.content,
            "word_count": res.word_count,
            "character_count": res.character_count,
            "model": res.model,
            "finish_reason": res.finish_reason,
            "status": res.status
        }

    def _generate_development_demo(self, prompt: str, language: str) -> AIServiceResponse:
        """Fallback mock generator for development/eval mode when GEMINI_API_KEY is not yet populated."""
        is_b = language.strip().lower() in ["bangla", "bengali", "bn", "বাংলা"]
        lines = [l.strip() for l in prompt.split("\n") if l.strip()]
        first_line = lines[0] if lines else "Content"
        clean_title = (
            first_line.replace('Create an exceptional, publication-ready, SEO-optimized blog article on: ', '')
            .replace('Write a high-converting, professional email for the following purpose: ', '')
            .strip('":')
        )

        if is_b:
            content = f"""# {clean_title}

**লক্ষ্যমাত্রা কিওয়ার্ডসমূহ:** এআই প্রযুক্তি, আধুনিক কনটেন্ট জেনারেশন, স্মার্ট অটোমেশন, ডিজিটাল মার্কেটিং

## ভূমিকা
বর্তমান ডিজিটাল যুগে কনটেন্টের মান এবং নির্ভুল উপস্থাপনা যেকোনো উদ্যোগের সফলতার মূল ভিত্তি। আধুনিক প্রযুক্তি ব্যবহারের মাধ্যমে আমরা এখন আরও দ্রুত এবং কার্যকরভাবে মানসম্মত কনটেন্ট তৈরি করতে সক্ষম।

## প্রধান বিশ্লেষণ ও মূল ধারণা
১. **সৃজনশীলতা এবং নির্ভুলতা:** কৃত্রিম বুদ্ধিমত্তার সহায়তায় ভাষার সৌন্দর্য বজায় রেখে প্রাঞ্জল লেখা প্রস্তুত করা সম্ভব।
২. **সময় এবং কর্মদক্ষতা বৃদ্ধি:** সনাতন পদ্ধতির তুলনায় বহুগুণ দ্রুত গবেষণালব্ধ তথ্য সংকলন করা যায়।
৩. **টার্গেটেড যোগাযোগ:** নির্দিষ্ট পাঠক ও দর্শকদের উদ্দেশ্যে প্রাসঙ্গিক ও আকর্ষণীয় বার্তা উপস্থাপন করা।

## বাস্তবমুখী প্রয়োগ ও কৌশল
- নিয়মিত কনটেন্ট অডিট ও এসইও অপ্টিমাইজেশন নিশ্চিত করুন।
- পাঠকদের আগ্রহ ও চাহিদাকে প্রাধান্য দিয়ে স্পষ্ট ও সরাসরি তথ্য পরিবেশন করুন।
- স্পষ্ট কল-টু-অ্যাকশন (CTA) যুক্ত করে ফলাফলের ধারাবাহিকতা রক্ষা করুন।

## উপসংহার
পরিকল্পিত এবং কৌশলগত কনটেন্ট যেকোনো উদ্যোগকে শীর্ষ পর্যায়ে পৌঁছে দিতে পারে। মানসম্মত ও প্রাসঙ্গিক লেখার মাধ্যমে আপনার লক্ষ্য অর্জন আরও সহজতর হবে।"""
        else:
            content = f"""# {clean_title}

**Target SEO Keywords:** AI generation, smart productivity, content strategy, digital workflow

## Introduction
In today's fast-paced digital ecosystem, producing high-impact, authentic, and engaging content is essential for establishing thought leadership and driving tangible business results. Modern artificial intelligence empowers creators, developers, and entrepreneurs to streamline this process without sacrificing narrative depth or stylistic nuance.

## Strategic Foundations & Key Insights
1. **Audience-Centric Value:** The most effective content directly addresses core pain points while delivering immediate, actionable clarity.
2. **Structural Flow & Readability:** Well-crafted subheadings, succinct paragraphs, and analytical takeaways ensure readers remain invested from start to finish.
3. **Data-Driven Optimization:** Strategic keyword integration and organic distribution amplify visibility across organic search engines and social algorithms.

## Actionable Methodologies & Best Practices
- **Iterate Rapidly:** Continuously test headline variations and opening hooks to maximize click-through and engagement rates.
- **Maintain Distinct Voice:** Infuse authoritative perspective and concrete examples to distinguish your narrative from generic copy.
- **Empower Your Audience:** Conclude with clear, friction-free calls-to-action that guide users toward the intended next step.

## Conclusion
By combining strategic planning with advanced automated generation, teams can consistently output publication-grade material at scale. Elevate your creative output and watch engagement metrics thrive."""

        words = len(content.split())
        return AIServiceResponse(
            content=content,
            word_count=words,
            character_count=len(content),
            model="gemini-1.5-pro (dev-mode)",
            language="Bangla" if is_b else "English",
            finish_reason="STOP",
            prompt_tokens=len(prompt.split()),
            candidates_tokens=words,
            total_tokens=len(prompt.split()) + words,
            latency_ms=120.0,
            status="success"
        )

    async def generate_feature_content(
        self,
        feature_slug: str,
        payload: Dict[str, Any],
        language: str = "English",
        model: Optional[str] = None
    ) -> Tuple[AIServiceResponse, str]:
        """
        High-level convenience method:
        1. Formulates the prompt and system instruction via `prompt_templates.py`
        2. Executes Gemini generation with resilience and retries
        3. Returns (AIServiceResponse, derived_title)
        """
        prompt_text, system_instruction, derived_title = get_prompt_for_feature(
            feature_slug=feature_slug,
            payload=payload,
            language=language
        )

        response = await self.generate(
            prompt=prompt_text,
            system_instruction=system_instruction,
            language=language,
            model=model
        )
        return response, derived_title


# Export central singleton instance
ai_service = GeminiAIService()
