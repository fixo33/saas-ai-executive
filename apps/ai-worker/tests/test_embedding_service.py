"""
Unit Tests for Embedding Service

Tests the OpenAI embedding generation functionality including
batch processing, error handling, and retry logic.
"""

import pytest
from unittest.mock import AsyncMock, patch, MagicMock
import openai
from openai import OpenAIError, RateLimitError, AuthenticationError

from app.services.embedding_service import EmbeddingService


class TestEmbeddingService:
    """Test cases for EmbeddingService"""

    @pytest.fixture
    def mock_api_key(self):
        """Fixture for test API key"""
        return "test-api-key-12345"

    @pytest.fixture
    def embedding_service(self, mock_api_key):
        """Fixture for EmbeddingService instance"""
        return EmbeddingService(api_key=mock_api_key)

    @pytest.fixture
    def sample_texts(self):
        """Fixture for sample texts"""
        return [
            "This is a sample text for testing.",
            "Another sample text with different content.",
            "Third sample text to test batch processing."
        ]

    @pytest.fixture
    def sample_embedding(self):
        """Fixture for sample embedding vector"""
        return [0.1] * 3072  # 3072-dimensional vector

    @pytest.fixture
    def mock_response(self, sample_embedding):
        """Fixture for mock OpenAI API response"""
        mock_response = MagicMock()
        mock_response.data = [
            MagicMock(embedding=sample_embedding),
            MagicMock(embedding=sample_embedding),
            MagicMock(embedding=sample_embedding)
        ]
        return mock_response

    def test_init_success(self, mock_api_key):
        """Test successful initialization"""
        service = EmbeddingService(api_key=mock_api_key)
        assert service.client is not None
        assert service.BATCH_SIZE == 15

    def test_init_no_api_key(self):
        """Test initialization fails without API key"""
        with pytest.raises(ValueError, match="OpenAI API key is required"):
            EmbeddingService(api_key="")

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_generate_embedding_single_text_success(
        self, mock_openai_client, embedding_service, sample_embedding
    ):
        """Test successful single text embedding generation"""
        # Setup mock
        mock_client_instance = AsyncMock()
        mock_openai_client.return_value = mock_client_instance
        mock_response = MagicMock()
        mock_response.data = [MagicMock(embedding=sample_embedding)]
        mock_client_instance.embeddings.create.return_value = mock_response

        # Recreate service with mocked client
        service = EmbeddingService(api_key="test-key")

        # Test
        result = await service.generate_embedding("Test text")

        # Assertions
        assert result == sample_embedding
        mock_client_instance.embeddings.create.assert_called_once_with(
            model="text-embedding-3-large",
            input=["Test text"]
        )

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_generate_embedding_empty_text(
        self, mock_openai_client, embedding_service
    ):
        """Test embedding generation fails with empty text"""
        service = EmbeddingService(api_key="test-key")

        with pytest.raises(ValueError, match="Text cannot be empty"):
            await service.generate_embedding("")

        with pytest.raises(ValueError, match="Text cannot be empty"):
            await service.generate_embedding("   ")

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_generate_embeddings_batch_success(
        self, mock_openai_client, embedding_service, sample_texts, sample_embedding, mock_response
    ):
        """Test successful batch embedding generation"""
        # Setup mock
        mock_client_instance = AsyncMock()
        mock_openai_client.return_value = mock_client_instance
        mock_client_instance.embeddings.create.return_value = mock_response

        # Recreate service with mocked client
        service = EmbeddingService(api_key="test-key")

        # Test
        result = await service.generate_embeddings(sample_texts)

        # Assertions
        assert len(result) == 3
        assert all(len(emb) == 3072 for emb in result)
        assert all(emb == sample_embedding for emb in result)

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_generate_embeddings_empty_list(
        self, mock_openai_client, embedding_service
    ):
        """Test embedding generation fails with empty list"""
        service = EmbeddingService(api_key="test-key")

        with pytest.raises(ValueError, match="Texts list cannot be empty"):
            await service.generate_embeddings([])

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_generate_embeddings_batch_processing(
        self, mock_openai_client, embedding_service, sample_embedding
    ):
        """Test batch processing with multiple batches"""
        # Create more texts than batch size
        texts = [f"Sample text {i}" for i in range(35)]  # 35 texts = 3 batches
        batch_size = 15

        # Setup mock
        mock_client_instance = AsyncMock()
        mock_openai_client.return_value = mock_client_instance

        # Configure mock to return appropriate responses for each batch
        def mock_create(*args, **kwargs):
            input_texts = kwargs['input']
            mock_response = MagicMock()
            mock_response.data = [
                MagicMock(embedding=[i] * 3072)
                for i in range(len(input_texts))
            ]
            return mock_response

        mock_client_instance.embeddings.create.side_effect = mock_create

        # Recreate service with mocked client
        service = EmbeddingService(api_key="test-key")
        service.BATCH_SIZE = batch_size  # Override batch size for testing

        # Test
        result = await service.generate_embeddings(texts)

        # Assertions
        assert len(result) == 35
        assert all(len(emb) == 3072 for emb in result)

        # Verify create was called 3 times (3 batches)
        assert mock_client_instance.embeddings.create.call_count == 3

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_rate_limit_retry(
        self, mock_openai_client, embedding_service, sample_embedding
    ):
        """Test retry logic on rate limit errors"""
        # Setup mock
        mock_client_instance = AsyncMock()
        mock_openai_client.return_value = mock_client_instance

        # First call raises rate limit, second call succeeds
        mock_response = MagicMock()
        mock_response.data = [MagicMock(embedding=sample_embedding)]
        mock_client_instance.embeddings.create.side_effect = [
            RateLimitError("Rate limit exceeded", response=MagicMock(), body={}),
            mock_response
        ]

        # Recreate service with mocked client
        service = EmbeddingService(api_key="test-key")

        # Test
        result = await service.generate_embedding("Test text")

        # Assertions
        assert result == sample_embedding
        assert mock_client_instance.embeddings.create.call_count == 2

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_authentication_error(
        self, mock_openai_client, embedding_service
    ):
        """Test authentication error handling"""
        from tenacity import RetryError

        # Setup mock
        mock_client_instance = AsyncMock()
        mock_openai_client.return_value = mock_client_instance
        mock_client_instance.embeddings.create.side_effect = AuthenticationError(
            "Invalid API key", response=MagicMock(), body={}
        )

        # Recreate service with mocked client
        service = EmbeddingService(api_key="invalid-key")

        # Test - should raise RetryError after retry attempts
        with pytest.raises(RetryError):
            await service.generate_embedding("Test text")

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_embedding_dimensions_validation(
        self, mock_openai_client, embedding_service
    ):
        """Test validation of embedding dimensions"""
        # Setup mock with wrong dimensions
        mock_client_instance = AsyncMock()
        mock_openai_client.return_value = mock_client_instance

        mock_response = MagicMock()
        # Return embedding with wrong dimensions
        mock_response.data = [MagicMock(embedding=[0.1] * 1000)]  # 1000 dimensions instead of 3072
        mock_client_instance.embeddings.create.return_value = mock_response

        # Recreate service with mocked client
        service = EmbeddingService(api_key="test-key")

        # Test
        with pytest.raises(ValueError, match="Expected 3072 dimensions, got 1000"):
            await service.generate_embedding("Test text")

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.AsyncOpenAI')
    async def test_max_retries_exceeded(
        self, mock_openai_client, embedding_service
    ):
        """Test behavior when max retries are exceeded"""
        from tenacity import RetryError

        # Setup mock that always fails
        mock_client_instance = AsyncMock()
        mock_openai_client.return_value = mock_client_instance
        mock_client_instance.embeddings.create.side_effect = OpenAIError("Persistent error")

        # Recreate service with mocked client
        service = EmbeddingService(api_key="test-key")

        # Test - should raise RetryError after retry attempts
        with pytest.raises(RetryError):
            await service.generate_embedding("Test text")

        # Verify retry attempts (should be called 3 times)
        assert mock_client_instance.embeddings.create.call_count == 3