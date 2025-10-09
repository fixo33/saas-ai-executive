"""
Unit tests for EmbeddingService

Tests cover:
- Successful embedding generation with correct dimensions
- Batch processing (15 chunks per batch)
- OpenAI API error handling (auth, rate limits, network)
- Retry logic for failed requests
"""

import pytest
from unittest.mock import Mock, patch, MagicMock
import openai
from app.services.embedding_service import EmbeddingService


@pytest.fixture
def mock_openai_client():
    """Mock OpenAI client for testing"""
    with patch('openai.OpenAI') as mock:
        yield mock


@pytest.fixture
def embedding_service(mock_openai_client):
    """Create EmbeddingService instance with mocked client"""
    return EmbeddingService(api_key="test-api-key")


class TestEmbeddingService:
    """Test cases for EmbeddingService"""

    def test_initialization_with_api_key(self, mock_openai_client):
        """Test EmbeddingService initializes correctly with API key"""
        service = EmbeddingService(api_key="test-key")
        assert service.client is not None
        mock_openai_client.assert_called_once_with(api_key="test-key")

    def test_initialization_without_api_key_raises_error(self):
        """Test EmbeddingService raises ValueError without API key"""
        with pytest.raises(ValueError, match="OpenAI API key is required"):
            EmbeddingService(api_key=None)

    def test_generate_embeddings_success(self, embedding_service, mock_openai_client):
        """Test successful embedding generation returns 3072-dim vectors"""
        # Mock OpenAI response
        mock_response = Mock()
        mock_response.data = [
            Mock(embedding=[0.1] * 3072),
            Mock(embedding=[0.2] * 3072),
        ]
        mock_openai_client.return_value.embeddings.create.return_value = mock_response

        # Test
        texts = ["test text 1", "test text 2"]
        embeddings = embedding_service.generate_embeddings(texts)

        # Verify
        assert len(embeddings) == 2
        assert len(embeddings[0]) == 3072
        assert len(embeddings[1]) == 3072
        assert embeddings[0] == [0.1] * 3072
        assert embeddings[1] == [0.2] * 3072

        # Verify OpenAI API called correctly
        mock_openai_client.return_value.embeddings.create.assert_called_once_with(
            model="text-embedding-3-large",
            input=texts
        )

    def test_batch_processing_single_batch(self, embedding_service, mock_openai_client):
        """Test texts are processed in single batch when <= BATCH_SIZE"""
        # Mock OpenAI response for 10 texts (less than BATCH_SIZE of 15)
        mock_response = Mock()
        mock_response.data = [Mock(embedding=[0.1] * 3072) for _ in range(10)]
        mock_openai_client.return_value.embeddings.create.return_value = mock_response

        texts = ["text"] * 10
        embeddings = embedding_service.generate_embeddings(texts)

        # Verify single API call
        assert mock_openai_client.return_value.embeddings.create.call_count == 1
        assert len(embeddings) == 10

    def test_batch_processing_multiple_batches(self, embedding_service, mock_openai_client):
        """Test texts are split into multiple batches when > BATCH_SIZE"""
        # Mock OpenAI response for 30 texts (2 batches of 15)
        mock_response = Mock()
        mock_response.data = [Mock(embedding=[0.1] * 3072) for _ in range(15)]
        mock_openai_client.return_value.embeddings.create.return_value = mock_response

        texts = ["text"] * 30  # 30 texts should be 2 batches
        embeddings = embedding_service.generate_embeddings(texts)

        # Verify two API calls (2 batches)
        assert mock_openai_client.return_value.embeddings.create.call_count == 2
        assert len(embeddings) == 30

    def test_batch_processing_partial_last_batch(self, embedding_service, mock_openai_client):
        """Test partial last batch when text count is not divisible by BATCH_SIZE"""
        # Mock responses: first batch 15, second batch 5
        mock_response_15 = Mock()
        mock_response_15.data = [Mock(embedding=[0.1] * 3072) for _ in range(15)]

        mock_response_5 = Mock()
        mock_response_5.data = [Mock(embedding=[0.2] * 3072) for _ in range(5)]

        mock_openai_client.return_value.embeddings.create.side_effect = [
            mock_response_15, mock_response_5
        ]

        texts = ["text"] * 20  # 20 texts = 1 batch of 15 + 1 batch of 5
        embeddings = embedding_service.generate_embeddings(texts)

        # Verify two API calls
        assert mock_openai_client.return_value.embeddings.create.call_count == 2
        assert len(embeddings) == 20

    def test_empty_texts_list_raises_error(self, embedding_service):
        """Test that empty texts list raises ValueError"""
        with pytest.raises(ValueError, match="Texts list cannot be empty"):
            embedding_service.generate_embeddings([])

    def test_openai_authentication_error(self, embedding_service, mock_openai_client):
        """Test AuthenticationError is raised and propagated"""
        mock_openai_client.return_value.embeddings.create.side_effect = (
            openai.AuthenticationError("Invalid API key")
        )

        with pytest.raises(openai.AuthenticationError):
            embedding_service.generate_embeddings(["test text"])

    def test_openai_rate_limit_error(self, embedding_service, mock_openai_client):
        """Test RateLimitError is raised and propagated"""
        mock_openai_client.return_value.embeddings.create.side_effect = (
            openai.RateLimitError("Rate limit exceeded")
        )

        with pytest.raises(openai.RateLimitError):
            embedding_service.generate_embeddings(["test text"])

    def test_openai_api_error(self, embedding_service, mock_openai_client):
        """Test generic OpenAIError is raised and propagated"""
        mock_openai_client.return_value.embeddings.create.side_effect = (
            openai.OpenAIError("API error")
        )

        with pytest.raises(openai.OpenAIError):
            embedding_service.generate_embeddings(["test text"])

    def test_embedding_dimension_verification(self, embedding_service, mock_openai_client):
        """Test that incorrect embedding dimensions raise ValueError"""
        # Mock response with wrong dimensions (1536 instead of 3072)
        mock_response = Mock()
        mock_response.data = [Mock(embedding=[0.1] * 1536)]  # Wrong dimensions
        mock_openai_client.return_value.embeddings.create.return_value = mock_response

        with pytest.raises(ValueError, match="Expected 3072 dimensions, got 1536"):
            embedding_service.generate_embeddings(["test text"])

    def test_retry_logic_on_rate_limit(self, embedding_service, mock_openai_client):
        """Test that retry logic works for rate limit errors"""
        from tenacity import RetryError

        # Mock rate limit error that succeeds on retry
        mock_openai_client.return_value.embeddings.create.side_effect = [
            openai.RateLimitError("Rate limit exceeded"),
            Mock(data=[Mock(embedding=[0.1] * 3072)])
        ]

        # Should succeed after retry
        embeddings = embedding_service.generate_embeddings(["test text"])
        assert len(embeddings) == 1
        assert len(embeddings[0]) == 3072

        # Should have been called twice (initial + retry)
        assert mock_openai_client.return_value.embeddings.create.call_count == 2

    def test_retry_logic_exhausted(self, embedding_service, mock_openai_client):
        """Test that retry logic eventually gives up after max attempts"""
        from tenacity import RetryError

        # Mock persistent rate limit error
        mock_openai_client.return_value.embeddings.create.side_effect = (
            openai.RateLimitError("Rate limit exceeded")
        )

        with pytest.raises(RetryError):
            embedding_service.generate_embeddings(["test text"])

        # Should have been called 3 times (initial + 2 retries)
        assert mock_openai_client.return_value.embeddings.create.call_count == 3

    def test_logging_on_success(self, embedding_service, mock_openai_client, caplog):
        """Test that success is logged correctly"""
        mock_response = Mock()
        mock_response.data = [Mock(embedding=[0.1] * 3072)]
        mock_openai_client.return_value.embeddings.create.return_value = mock_response

        with caplog.at_level("INFO"):
            embedding_service.generate_embeddings(["test text"])

        # Check that success was logged
        assert "Generated 1 embeddings" in caplog.text
        assert "Successfully generated 1 embeddings total" in caplog.text

    def test_logging_on_batch_processing(self, embedding_service, mock_openai_client, caplog):
        """Test that batch processing is logged correctly"""
        mock_response = Mock()
        mock_response.data = [Mock(embedding=[0.1] * 3072) for _ in range(15)]
        mock_openai_client.return_value.embeddings.create.return_value = mock_response

        texts = ["text"] * 30  # 2 batches

        with caplog.at_level("INFO"):
            embedding_service.generate_embeddings(texts)

        # Check that batch processing was logged
        assert "Generating embeddings for 30 texts in batches of 15" in caplog.text
        assert "Processing batch 1/2 with 15 texts" in caplog.text
        assert "Processing batch 2/2 with 15 texts" in caplog.text
        assert "Completed batch 1/2" in caplog.text
        assert "Completed batch 2/2" in caplog.text