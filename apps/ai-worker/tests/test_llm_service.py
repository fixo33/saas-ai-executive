"""
Unit tests for LLMService

This module tests the LLM generation functionality including:
- OpenAI API integration
- Retry logic and error handling
- Configuration and timeouts
- Health check functionality
"""

import pytest
import asyncio
from unittest.mock import AsyncMock, MagicMock, patch, ANY
from openai import OpenAIError, RateLimitError, APITimeoutError, AuthenticationError

from app.services.llm_service import (
    LLMService,
    LLMGenerationError,
    OpenAIRateLimitError,
    OpenAITimeoutError,
    OpenAIAuthError,
    OpenAIServiceUnavailableError
)


class TestLLMService:
    """Test suite for LLMService"""

    @pytest.fixture
    def mock_openai_client(self):
        """Mock AsyncOpenAI client"""
        mock_client = AsyncMock()
        return mock_client

    @pytest.fixture
    def llm_service(self, mock_openai_client):
        """Create LLMService instance with mocked dependencies"""
        with patch('app.services.llm_service.AsyncOpenAI', return_value=mock_openai_client):
            service = LLMService(api_key="test-key")
            return service

    @pytest.fixture
    def sample_messages(self):
        """Sample messages for testing"""
        return [
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": "Hello, how are you?"}
        ]

    @pytest.fixture
    def mock_openai_response(self):
        """Mock OpenAI API response"""
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(
                message=MagicMock(
                    content="I'm doing well, thank you for asking! How can I help you today?"
                )
            )
        ]
        mock_response.usage = MagicMock()
        mock_response.usage.total_tokens = 25
        return mock_response

    @pytest.mark.asyncio
    async def test_generate_completion_success(self, llm_service, mock_openai_client, sample_messages, mock_openai_response):
        """Test successful LLM completion generation"""
        # Setup mock
        mock_openai_client.chat.completions.create.return_value = mock_openai_response

        # Execute
        result = await llm_service.generate_completion(
            messages=sample_messages,
            correlation_id="test-correlation-id"
        )

        # Assert
        assert result == "I'm doing well, thank you for asking! How can I help you today?"

        # Verify API call
        mock_openai_client.chat.completions.create.assert_called_once_with(
            model="gpt-5",
            messages=sample_messages,
            temperature=0.7,
            max_tokens=2000,
            timeout=30
        )

    @pytest.mark.asyncio
    async def test_generate_completion_with_custom_temperature(self, llm_service, mock_openai_client, sample_messages, mock_openai_response):
        """Test LLM completion with custom temperature"""
        # Setup mock
        mock_openai_client.chat.completions.create.return_value = mock_openai_response

        # Execute
        result = await llm_service.generate_completion(
            messages=sample_messages,
            temperature=0.5,
            correlation_id="test-correlation-id"
        )

        # Assert
        assert result == "I'm doing well, thank you for asking! How can I help you today?"

        # Verify API call with custom temperature
        mock_openai_client.chat.completions.create.assert_called_once_with(
            model="gpt-5",
            messages=sample_messages,
            temperature=0.5,  # Custom temperature
            max_tokens=2000,
            timeout=30
        )

    @pytest.mark.asyncio
    async def test_generate_completion_retry_logic_rate_limit(self, llm_service, mock_openai_client, sample_messages, mock_openai_response):
        """Test retry logic on rate limit errors"""
        # Setup mock to raise rate limit error twice, then succeed
        mock_openai_client.chat.completions.create.side_effect = [
            RateLimitError(message="Rate limit exceeded", response=MagicMock(), body={}),
            RateLimitError(message="Rate limit exceeded", response=MagicMock(), body={}),
            mock_openai_response
        ]

        # Mock asyncio.sleep to avoid actual delays in tests
        with patch('asyncio.sleep', new_callable=AsyncMock) as mock_sleep:
            # Execute
            result = await llm_service.generate_completion(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            )

            # Assert
            assert result == "I'm doing well, thank you for asking! How can I help you today?"

            # Verify retry attempts
            assert mock_openai_client.chat.completions.create.call_count == 3
            assert mock_sleep.call_count == 2  # Should have slept twice

    @pytest.mark.asyncio
    async def test_generate_completion_timeout_handling(self, llm_service, mock_openai_client, sample_messages):
        """Test timeout error handling"""
        # Setup mock to raise timeout error
        mock_openai_client.chat.completions.create.side_effect = APITimeoutError("Request timeout")

        with patch('asyncio.sleep', new_callable=AsyncMock):
            # Execute and assert
            with pytest.raises(LLMGenerationError, match="Failed to generate completion"):
                await llm_service.generate_completion(
                    messages=sample_messages,
                    correlation_id="test-correlation-id"
                )

            # Verify retry attempts
            assert mock_openai_client.chat.completions.create.call_count == 4  # 1 initial + 3 retries

    @pytest.mark.asyncio
    async def test_generate_completion_auth_error_no_retry(self, llm_service, mock_openai_client, sample_messages):
        """Test that authentication errors are not retried"""
        # Setup mock to raise auth error
        mock_openai_client.chat.completions.create.side_effect = AuthenticationError(
            message="Invalid API key",
            response=MagicMock(),
            body={}
        )

        with patch('asyncio.sleep', new_callable=AsyncMock) as mock_sleep:
            # Execute and assert
            with pytest.raises(LLMGenerationError, match="OpenAI authentication failed"):
                await llm_service.generate_completion(
                    messages=sample_messages,
                    correlation_id="test-correlation-id"
                )

            # Verify no retries for auth errors
            assert mock_openai_client.chat.completions.create.call_count == 1
            assert mock_sleep.call_count == 0

    @pytest.mark.asyncio
    async def test_generate_completion_empty_response_error(self, llm_service, mock_openai_client, sample_messages):
        """Test handling of empty responses from OpenAI"""
        # Setup mock with empty response
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(message=MagicMock(content=""))  # Empty content
        ]
        mock_openai_client.chat.completions.create.return_value = mock_response

        # Execute and assert
        with pytest.raises(LLMGenerationError, match="Empty response from OpenAI API"):
            await llm_service.generate_completion(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            )

    @pytest.mark.asyncio
    async def test_generate_completion_empty_messages_validation(self, llm_service):
        """Test validation of empty messages"""
        # Execute and assert
        with pytest.raises(ValueError, match="Messages cannot be empty"):
            await llm_service.generate_completion(messages=[])

    @pytest.mark.asyncio
    async def test_health_check_success(self, llm_service, mock_openai_client, mock_openai_response):
        """Test successful health check"""
        # Setup mock
        mock_openai_client.chat.completions.create.return_value = mock_openai_response

        # Execute
        result = await llm_service.health_check()

        # Assert
        assert result["status"] == "healthy"
        assert result["model"] == "gpt-5"
        assert "latency_seconds" in result
        assert result["response_preview"] == "I'm doing well, thank you for asking! How can I he"

    @pytest.mark.asyncio
    async def test_health_check_failure(self, llm_service, mock_openai_client):
        """Test health check failure"""
        # Setup mock to raise error
        mock_openai_client.chat.completions.create.side_effect = OpenAIError("API Error")

        # Execute
        result = await llm_service.health_check()

        # Assert
        assert result["status"] == "unhealthy"
        assert result["error"] == "Failed to generate completion after 4 attempts: API Error"
        assert result["model"] == "gpt-5"

    def test_llm_service_initialization(self):
        """Test LLMService initialization with default config"""
        with patch('app.services.llm_service.AsyncOpenAI') as mock_openai:
            service = LLMService(api_key="test-key")

            # Verify client was created with correct API key
            mock_openai.assert_called_once_with(api_key="test-key")

            # Verify default configuration
            assert service.model == "gpt-5"
            assert service.temperature == 0.7
            assert service.max_tokens == 2000
            assert service.timeout == 30
            assert service.max_retries == 3

    def test_llm_service_initialization_with_config_key(self):
        """Test LLMService initialization with config API key"""
        with patch('app.services.llm_service.config') as mock_config, \
             patch('app.services.llm_service.AsyncOpenAI') as mock_openai:

            mock_config.OPENAI_API_KEY = "config-key"

            service = LLMService()  # No API key passed

            # Verify client was created with config key
            mock_openai.assert_called_once_with(api_key="config-key")

    @pytest.mark.asyncio
    async def test_generate_completion_with_correlation_id_generation(self, llm_service, mock_openai_client, mock_openai_response):
        """Test that correlation ID is generated when not provided"""
        # Setup mock
        mock_openai_client.chat.completions.create.return_value = mock_openai_response

        # Execute without correlation_id
        result = await llm_service.generate_completion(
            messages=[{"role": "user", "content": "test"}]
        )

        # Assert result is valid
        assert result == "I'm doing well, thank you for asking! How can I help you today?"

        # Verify API call was made
        mock_openai_client.chat.completions.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_generate_completion_exponential_backoff(self, llm_service, mock_openai_client, sample_messages, mock_openai_response):
        """Test exponential backoff in retry logic"""
        # Setup mock to fail twice, then succeed
        mock_openai_client.chat.completions.create.side_effect = [
            RateLimitError(message="Rate limit", response=MagicMock(), body={}),
            RateLimitError(message="Rate limit", response=MagicMock(), body={}),
            mock_openai_response
        ]

        with patch('asyncio.sleep', new_callable=AsyncMock) as mock_sleep:
            # Execute
            await llm_service.generate_completion(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            )

            # Verify exponential backoff: first 1s, then 2s
            from unittest.mock import call
            expected_calls = [call(1), call(2)]
            mock_sleep.assert_has_calls(expected_calls)

    @pytest.mark.asyncio
    async def test_generate_completion_asyncio_timeout(self, llm_service, mock_openai_client, sample_messages):
        """Test handling of asyncio timeout errors"""
        # Setup mock to raise asyncio timeout
        mock_openai_client.chat.completions.create.side_effect = asyncio.TimeoutError("Request timeout")

        with patch('asyncio.sleep', new_callable=AsyncMock):
            # Execute and assert
            with pytest.raises(LLMGenerationError, match="Failed to generate completion"):
                await llm_service.generate_completion(
                    messages=sample_messages,
                    correlation_id="test-correlation-id"
                )

            # Verify retry attempts
            assert mock_openai_client.chat.completions.create.call_count == 4

    @pytest.mark.asyncio
    async def test_generate_completion_custom_error_types(self, llm_service, mock_openai_client, sample_messages):
        """Test that custom error types are raised correctly"""
        # Test RateLimitError -> OpenAIRateLimitError
        mock_openai_client.chat.completions.create.side_effect = RateLimitError(
            message="Rate limit exceeded", response=MagicMock(), body={}
        )

        with patch('asyncio.sleep', new_callable=AsyncMock):
            with pytest.raises(OpenAIRateLimitError, match="AI service temporarily unavailable due to high demand"):
                await llm_service.generate_completion(
                    messages=sample_messages,
                    correlation_id="test-correlation-id"
                )

        # Reset mock
        mock_openai_client.reset_mock()

        # Test APITimeoutError -> OpenAITimeoutError
        mock_openai_client.chat.completions.create.side_effect = APITimeoutError("Request timeout")

        with patch('asyncio.sleep', new_callable=AsyncMock):
            with pytest.raises(OpenAITimeoutError, match="AI service request timed out"):
                await llm_service.generate_completion(
                    messages=sample_messages,
                    correlation_id="test-correlation-id"
                )

        # Reset mock
        mock_openai_client.reset_mock()

        # Test AuthenticationError -> OpenAIAuthError
        mock_openai_client.chat.completions.create.side_effect = AuthenticationError(
            message="Invalid API key", response=MagicMock(), body={}
        )

        with pytest.raises(OpenAIAuthError, match="AI service configuration error"):
            await llm_service.generate_completion(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            )

        # Reset mock
        mock_openai_client.reset_mock()

        # Test ServiceUnavailable errors (503, 502, 504) -> OpenAIServiceUnavailableError
        mock_openai_client.chat.completions.create.side_effect = OpenAIError("503 Service Unavailable")

        with patch('asyncio.sleep', new_callable=AsyncMock):
            with pytest.raises(OpenAIServiceUnavailableError, match="AI service temporarily unavailable"):
                await llm_service.generate_completion(
                    messages=sample_messages,
                    correlation_id="test-correlation-id"
                )

        # Reset mock
        mock_openai_client.reset_mock()

        # Test generic OpenAIError -> LLMGenerationError with OPENAI_UNAVAILABLE
        mock_openai_client.chat.completions.create.side_effect = OpenAIError("Generic API error")

        with patch('asyncio.sleep', new_callable=AsyncMock):
            with pytest.raises(LLMGenerationError, match="AI service temporarily unavailable") as exc_info:
                await llm_service.generate_completion(
                    messages=sample_messages,
                    correlation_id="test-correlation-id"
                )

            # Verify the error code
            assert exc_info.value.error_code == "OPENAI_UNAVAILABLE"

    @pytest.mark.asyncio
    async def test_generate_completion_stream_error_types(self, llm_service, mock_openai_client, sample_messages):
        """Test custom error types in streaming mode"""
        # Mock stream response for testing
        mock_stream = AsyncMock()
        mock_stream.__aiter__ = AsyncMock(return_value=iter([]))
        mock_openai_client.chat.completions.create.return_value = mock_stream

        # Test RateLimitError in streaming
        mock_openai_client.chat.completions.create.side_effect = RateLimitError(
            message="Rate limit exceeded", response=MagicMock(), body={}
        )

        with pytest.raises(OpenAIRateLimitError, match="AI service temporarily unavailable due to high demand"):
            async for chunk in llm_service.generate_completion_stream(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            ):
                pass

        # Reset mock
        mock_openai_client.reset_mock()
        mock_stream.__aiter__ = AsyncMock(return_value=iter([]))
        mock_openai_client.chat.completions.create.return_value = mock_stream

        # Test APITimeoutError in streaming
        mock_openai_client.chat.completions.create.side_effect = APITimeoutError("Request timeout")

        with pytest.raises(OpenAITimeoutError, match="AI service request timed out"):
            async for chunk in llm_service.generate_completion_stream(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            ):
                pass

        # Reset mock
        mock_openai_client.reset_mock()
        mock_stream.__aiter__ = AsyncMock(return_value=iter([]))
        mock_openai_client.chat.completions.create.return_value = mock_stream

        # Test AuthenticationError in streaming
        mock_openai_client.chat.completions.create.side_effect = AuthenticationError(
            message="Invalid API key", response=MagicMock(), body={}
        )

        with pytest.raises(OpenAIAuthError, match="AI service configuration error"):
            async for chunk in llm_service.generate_completion_stream(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            ):
                pass

        # Reset mock
        mock_openai_client.reset_mock()
        mock_stream.__aiter__ = AsyncMock(return_value=iter([]))
        mock_openai_client.chat.completions.create.return_value = mock_stream

        # Test ServiceUnavailable in streaming
        mock_openai_client.chat.completions.create.side_effect = OpenAIError("503 Service Unavailable")

        with pytest.raises(OpenAIServiceUnavailableError, match="AI service temporarily unavailable"):
            async for chunk in llm_service.generate_completion_stream(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            ):
                pass

    @pytest.mark.asyncio
    async def test_generate_completion_stream_success(self, llm_service, mock_openai_client, sample_messages):
        """Test successful streaming completion"""
        # Mock streaming response
        mock_chunks = [
            MagicMock(choices=[MagicMock(delta=MagicMock(content="Hello"))]),
            MagicMock(choices=[MagicMock(delta=MagicMock(content=" world"))]),
            MagicMock(choices=[MagicMock(delta=MagicMock(content="!"))]),
        ]

        mock_stream = AsyncMock()
        mock_stream.__aiter__ = AsyncMock(return_value=iter(mock_chunks))
        mock_openai_client.chat.completions.create.return_value = mock_stream

        # Execute
        chunks = []
        async for chunk in llm_service.generate_completion_stream(
            messages=sample_messages,
            correlation_id="test-correlation-id"
        ):
            chunks.append(chunk)

        # Assert
        assert chunks == ["Hello", " world", "!"]

        # Verify API call
        mock_openai_client.chat.completions.create.assert_called_once_with(
            model="gpt-5",
            messages=sample_messages,
            temperature=0.7,
            max_tokens=2000,
            timeout=30,
            stream=True
        )

    @pytest.mark.asyncio
    async def test_generate_completion_stream_timeout_error(self, llm_service, mock_openai_client, sample_messages):
        """Test timeout error handling in streaming mode"""
        mock_openai_client.chat.completions.create.side_effect = asyncio.TimeoutError("Request timeout")

        with pytest.raises(OpenAITimeoutError, match="AI service request timed out"):
            async for chunk in llm_service.generate_completion_stream(
                messages=sample_messages,
                correlation_id="test-correlation-id"
            ):
                pass

    @pytest.mark.asyncio
    async def test_generate_completion_stream_empty_messages_validation(self, llm_service):
        """Test validation of empty messages in streaming mode"""
        with pytest.raises(ValueError, match="Messages cannot be empty"):
            async for chunk in llm_service.generate_completion_stream(messages=[]):
                pass

    def test_custom_error_types_initialization(self):
        """Test custom error types have correct error codes"""
        # Test custom error types have correct error codes
        rate_limit_error = OpenAIRateLimitError("Test message")
        assert rate_limit_error.error_code == "OPENAI_RATE_LIMIT"

        timeout_error = OpenAITimeoutError("Test message")
        assert timeout_error.error_code == "OPENAI_TIMEOUT"

        auth_error = OpenAIAuthError("Test message")
        assert auth_error.error_code == "OPENAI_AUTH_ERROR"

        service_unavailable_error = OpenAIServiceUnavailableError("Test message")
        assert service_unavailable_error.error_code == "OPENAI_SERVICE_UNAVAILABLE"

        # Test base LLMGenerationError
        general_error = LLMGenerationError("Test message")
        assert general_error.error_code == "LLM_GENERATION_FAILED"

        # Test LLMGenerationError with custom error code
        custom_error = LLMGenerationError("Test message", "CUSTOM_ERROR")
        assert custom_error.error_code == "CUSTOM_ERROR"