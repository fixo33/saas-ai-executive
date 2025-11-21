"""
Service for generating LLM completions using OpenAI GPT-5.

This module provides a robust service for calling OpenAI's Chat Completions API
with retry logic, timeout handling, and structured logging.
"""

import logging
import asyncio
from typing import Dict, List, Optional, Any, AsyncIterator
from openai import AsyncOpenAI
from openai import OpenAIError, RateLimitError, APITimeoutError, AuthenticationError

from app.config import config

logger = logging.getLogger(__name__)


class LLMGenerationError(Exception):
    """Base custom exception for LLM generation failures"""
    def __init__(self, message: str, error_code: str = "LLM_GENERATION_FAILED"):
        self.error_code = error_code
        super().__init__(message)


class OpenAIRateLimitError(LLMGenerationError):
    """Custom exception for OpenAI rate limit errors"""
    def __init__(self, message: str):
        super().__init__(message, "OPENAI_RATE_LIMIT")


class OpenAITimeoutError(LLMGenerationError):
    """Custom exception for OpenAI timeout errors"""
    def __init__(self, message: str):
        super().__init__(message, "OPENAI_TIMEOUT")


class OpenAIAuthError(LLMGenerationError):
    """Custom exception for OpenAI authentication errors"""
    def __init__(self, message: str):
        super().__init__(message, "OPENAI_AUTH_ERROR")


class OpenAIServiceUnavailableError(LLMGenerationError):
    """Custom exception for OpenAI service unavailability errors"""
    def __init__(self, message: str):
        super().__init__(message, "OPENAI_SERVICE_UNAVAILABLE")


class LLMService:
    """
    Service for generating LLM completions using OpenAI GPT-5.

    Features:
    - Configurable model, temperature, max tokens, and timeout
    - Retry logic with exponential backoff for transient failures
    - Structured logging with correlation IDs
    - Proper error handling for different OpenAI API error types
    """

    def __init__(self, api_key: str = None):
        """
        Initialize LLM service with OpenAI client.

        Args:
            api_key: OpenAI API key (defaults to config.OPENAI_API_KEY)
        """
        self.client = AsyncOpenAI(api_key=api_key or config.OPENAI_API_KEY)
        self.model = config.LLM_MODEL
        self.temperature = config.LLM_TEMPERATURE
        self.max_tokens = config.LLM_MAX_TOKENS
        self.timeout = config.LLM_TIMEOUT
        self.max_retries = config.LLM_MAX_RETRIES

        logger.info(
            "LLM Service initialized",
            extra={
                "model": self.model,
                "temperature": self.temperature,
                "max_tokens": self.max_tokens,
                "timeout": self.timeout,
                "max_retries": self.max_retries
            }
        )

    async def generate_completion(
        self,
        messages: List[Dict[str, str]],
        temperature: Optional[float] = None,
        correlation_id: Optional[str] = None
    ) -> str:
        """
        Generate LLM completion from messages.

        Args:
            messages: OpenAI Chat Completions API format messages
            temperature: Override default temperature (optional)
            correlation_id: Unique identifier for request tracking

        Returns:
            Generated response text

        Raises:
            LLMGenerationError: If API call fails after retries
        """
        if not messages:
            raise ValueError("Messages cannot be empty")

        correlation_id = correlation_id or f"llm_gen_{hash(str(messages)) % 1000000}"

        logger.info(
            "Starting LLM completion generation",
            extra={
                "correlation_id": correlation_id,
                "message_count": len(messages),
                "temperature": temperature or self.temperature,
                "model": self.model
            }
        )

        last_exception = None
        retry_delays = [1, 2, 4]  # Exponential backoff: 1s, 2s, 4s

        for attempt in range(self.max_retries + 1):  # +1 for initial attempt
            try:
                start_time = asyncio.get_event_loop().time()

                response = await self.client.chat.completions.create(
                    model=self.model,
                    messages=messages,
                    temperature=temperature or self.temperature,
                    max_completion_tokens=self.max_tokens,
                    timeout=self.timeout
                )

                end_time = asyncio.get_event_loop().time()
                latency = end_time - start_time

                # Extract response content
                response_text = response.choices[0].message.content

                if not response_text:
                    raise LLMGenerationError("Empty response from OpenAI API")

                logger.info(
                    "LLM completion generated successfully",
                    extra={
                        "correlation_id": correlation_id,
                        "attempt": attempt + 1,
                        "latency_seconds": round(latency, 2),
                        "response_length": len(response_text),
                        "tokens_used": response.usage.total_tokens if response.usage else None
                    }
                )

                return response_text

            except RateLimitError as e:
                last_exception = e
                logger.warning(
                    "OpenAI rate limit hit",
                    extra={
                        "correlation_id": correlation_id,
                        "attempt": attempt + 1,
                        "error": str(e)
                    }
                )

                if attempt < self.max_retries:
                    delay = retry_delays[min(attempt, len(retry_delays) - 1)]
                    logger.info(f"Retrying in {delay}s due to rate limit")
                    await asyncio.sleep(delay)
                    continue

            except APITimeoutError as e:
                last_exception = e
                logger.warning(
                    "OpenAI API timeout",
                    extra={
                        "correlation_id": correlation_id,
                        "attempt": attempt + 1,
                        "timeout": self.timeout,
                        "error": str(e)
                    }
                )

                if attempt < self.max_retries:
                    delay = retry_delays[min(attempt, len(retry_delays) - 1)]
                    logger.info(f"Retrying in {delay}s due to timeout")
                    await asyncio.sleep(delay)
                    continue

            except AuthenticationError as e:
                # Authentication errors should not be retried
                logger.error(
                    "OpenAI authentication error",
                    extra={
                        "correlation_id": correlation_id,
                        "error": str(e)
                    }
                )
                raise OpenAIAuthError("AI service configuration error. Please contact support.")

            except OpenAIError as e:
                last_exception = e
                logger.warning(
                    "OpenAI API error",
                    extra={
                        "correlation_id": correlation_id,
                        "attempt": attempt + 1,
                        "error_type": type(e).__name__,
                        "error": str(e)
                    }
                )

                if attempt < self.max_retries:
                    delay = retry_delays[min(attempt, len(retry_delays) - 1)]
                    logger.info(f"Retrying in {delay}s due to API error")
                    await asyncio.sleep(delay)
                    continue

            except asyncio.TimeoutError as e:
                last_exception = e
                logger.warning(
                    "LLM generation timeout",
                    extra={
                        "correlation_id": correlation_id,
                        "attempt": attempt + 1,
                        "timeout": self.timeout,
                        "error": str(e)
                    }
                )

                if attempt < self.max_retries:
                    delay = retry_delays[min(attempt, len(retry_delays) - 1)]
                    logger.info(f"Retrying in {delay}s due to timeout")
                    await asyncio.sleep(delay)
                    continue

        # All retries exhausted
        logger.error(
            "LLM generation failed after all retries",
            extra={
                "correlation_id": correlation_id,
                "total_attempts": self.max_retries + 1,
                "final_error": str(last_exception) if last_exception else "Unknown error"
            }
        )

        # Determine the appropriate error type based on the last exception
        if isinstance(last_exception, RateLimitError):
            raise OpenAIRateLimitError("AI service temporarily unavailable due to high demand. Please try again in a moment.")
        elif isinstance(last_exception, APITimeoutError) or isinstance(last_exception, asyncio.TimeoutError):
            raise OpenAITimeoutError("AI service request timed out. Please try again.")
        elif isinstance(last_exception, AuthenticationError):
            raise OpenAIAuthError("AI service configuration error. Please contact support.")
        elif last_exception and any(code in str(last_exception) for code in ['503', '502', '504']):
            raise OpenAIServiceUnavailableError("AI service temporarily unavailable. Please try again in a moment.")
        else:
            raise LLMGenerationError("AI service temporarily unavailable. Please try again in a moment.", "OPENAI_UNAVAILABLE")

    async def generate_completion_stream(
        self,
        messages: List[Dict[str, str]],
        temperature: Optional[float] = None,
        correlation_id: Optional[str] = None
    ) -> AsyncIterator[str]:
        """
        Generate streaming LLM completion from messages.

        Args:
            messages: OpenAI Chat Completions API format messages
            temperature: Override default temperature (optional)
            correlation_id: Unique identifier for request tracking

        Yields:
            String deltas from OpenAI streaming response

        Raises:
            LLMGenerationError: If API call fails (no retries during streaming)
        """
        if not messages:
            raise ValueError("Messages cannot be empty")

        correlation_id = correlation_id or f"llm_stream_{hash(str(messages)) % 1000000}"

        logger.info(
            "Starting LLM streaming completion",
            extra={
                "correlation_id": correlation_id,
                "message_count": len(messages),
                "temperature": temperature or self.temperature,
                "model": self.model
            }
        )

        try:
            start_time = asyncio.get_event_loop().time()
            # temperature or 
            stream = await self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                timeout=self.timeout,
                stream=True  # Enable streaming
            )

            # temperature=self.temperature,
            # max_completion_tokens=self.max_tokens,

            end_time = asyncio.get_event_loop().time()
            connection_latency = end_time - start_time

            logger.info(
                "LLM stream connection established",
                extra={
                    "correlation_id": correlation_id,
                    "connection_latency_seconds": round(connection_latency, 2)
                }
            )

            chunk_count = 0
            content_count = 0
            async for chunk in stream:
                chunk_count += 1
                # Extract content delta from streaming chunk
                delta = chunk.choices[0].delta.content

                if delta:
                    content_count += 1
                    yield delta

            logger.info(
                "LLM streaming completed successfully",
                extra={
                    "correlation_id": correlation_id,
                    "status": "completed",
                    "total_chunks": chunk_count,
                    "content_chunks": content_count
                }
            )

        except RateLimitError as e:
            logger.error(
                "OpenAI rate limit hit during streaming",
                extra={
                    "correlation_id": correlation_id,
                    "error": str(e)
                }
            )
            raise OpenAIRateLimitError("AI service temporarily unavailable due to high demand. Please try again in a moment.")

        except APITimeoutError as e:
            logger.error(
                "OpenAI API timeout during streaming",
                extra={
                    "correlation_id": correlation_id,
                    "timeout": self.timeout,
                    "error": str(e)
                }
            )
            raise OpenAITimeoutError("AI service request timed out. Please try again.")

        except AuthenticationError as e:
            logger.error(
                "OpenAI authentication error during streaming",
                extra={
                    "correlation_id": correlation_id,
                    "error": str(e)
                }
            )
            raise OpenAIAuthError("AI service configuration error. Please contact support.")

        except OpenAIError as e:
            logger.error(
                "OpenAI API error during streaming",
                extra={
                    "correlation_id": correlation_id,
                    "error_type": type(e).__name__,
                    "error": str(e)
                }
            )
            # Check for service unavailable errors
            if any(code in str(e) for code in ['503', '502', '504']):
                raise OpenAIServiceUnavailableError("AI service temporarily unavailable. Please try again in a moment.")
            else:
                raise LLMGenerationError("AI service temporarily unavailable. Please try again in a moment.", "OPENAI_UNAVAILABLE")

        except asyncio.TimeoutError as e:
            logger.error(
                "LLM streaming timeout",
                extra={
                    "correlation_id": correlation_id,
                    "timeout": self.timeout,
                    "error": str(e)
                }
            )
            raise OpenAITimeoutError("AI service request timed out. Please try again.")

        except Exception as e:
            logger.error(
                "Unexpected error during LLM streaming",
                extra={
                    "correlation_id": correlation_id,
                    "error_type": type(e).__name__,
                    "error": str(e)
                }
            )
            raise LLMGenerationError(f"Unexpected streaming error: {str(e)}")

    async def health_check(self) -> Dict[str, Any]:
        """
        Perform health check on OpenAI API connectivity.

        Returns:
            Dict with health status and details
        """
        try:
            # Simple test message
            test_messages = [
                {"role": "system", "content": "You are a helpful assistant."},
                {"role": "user", "content": "Say 'OK' if you can receive this message."}
            ]

            start_time = asyncio.get_event_loop().time()
            response = await self.generate_completion(test_messages)
            end_time = asyncio.get_event_loop().time()

            return {
                "status": "healthy",
                "latency_seconds": round(end_time - start_time, 2),
                "model": self.model,
                "response_preview": response[:50] if response else None
            }

        except Exception as e:
            logger.error(f"LLM health check failed: {str(e)}")
            return {
                "status": "unhealthy",
                "error": str(e),
                "model": self.model
            }