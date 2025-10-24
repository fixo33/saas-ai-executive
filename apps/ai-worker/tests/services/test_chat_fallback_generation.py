"""
Unit tests for ChatService fallback generation functionality (Story 2)

Tests the GeneralKnowledgePrompt and _generate_fallback_response method.
"""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from app.services.chat_service import ChatService, ResponseType, FallbackReason
from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.services.llm_service import LLMService
from app.prompts.strategic_response import StrategicResponsePrompt
from app.prompts.general_knowledge import GeneralKnowledgePrompt


@pytest.fixture
def mock_embedding_service():
    """Create a mock embedding service"""
    service = AsyncMock(spec=EmbeddingService)
    service.generate_embedding.return_value = [0.1] * 3072
    return service


@pytest.fixture
def mock_vector_store():
    """Create a mock vector store"""
    store = AsyncMock(spec=VectorStore)
    store.get_tenant_document_count.return_value = 5
    store.semantic_search.return_value = []
    return store


@pytest.fixture
def mock_llm_service():
    """Create a mock LLM service"""
    service = AsyncMock(spec=LLMService)
    return service


@pytest.fixture
def mock_prompt_template():
    """Create a mock strategic response prompt"""
    template = MagicMock(spec=StrategicResponsePrompt)
    template.format_context.return_value = "Mock formatted context"
    template.render.return_value = {"messages": [{"role": "system", "content": "Mock"}]}
    return template


@pytest.fixture
def chat_service(mock_embedding_service, mock_vector_store, mock_llm_service, mock_prompt_template):
    """Create a ChatService instance with mocked dependencies"""
    return ChatService(
        embedding_service=mock_embedding_service,
        vector_store=mock_vector_store,
        llm_service=mock_llm_service,
        prompt_template=mock_prompt_template
    )


class TestGeneralKnowledgePrompt:
    """Test suite for GeneralKnowledgePrompt class"""

    def test_render_english(self):
        """Test prompt rendering in English."""
        query = "What is the capital of Guatemala?"

        messages = GeneralKnowledgePrompt.render(query=query, language="en")

        assert len(messages) == 2
        assert messages[0]['role'] == 'system'
        assert 'general knowledge' in messages[0]['content'].lower()
        assert 'accurate' in messages[0]['content'].lower()
        assert messages[1]['role'] == 'user'
        assert query in messages[1]['content']
        assert 'general knowledge' in messages[1]['content'].lower()

    def test_render_spanish(self):
        """Test prompt rendering in Spanish."""
        query = "¿Cuál es la capital de Guatemala?"

        messages = GeneralKnowledgePrompt.render(query=query, language="es")

        assert len(messages) == 2
        assert messages[0]['role'] == 'system'
        assert 'conocimiento general' in messages[0]['content'].lower()
        assert 'preciso' in messages[0]['content'].lower()
        assert messages[1]['role'] == 'user'
        assert query in messages[1]['content']
        assert 'conocimiento general' in messages[1]['content'].lower()

    def test_render_invalid_language(self):
        """Test that invalid language raises ValueError."""
        with pytest.raises(ValueError, match="Language must be 'en' or 'es'"):
            GeneralKnowledgePrompt.render(query="test", language="fr")

    def test_render_empty_query(self):
        """Test that empty query raises ValueError."""
        with pytest.raises(ValueError, match="Query cannot be empty"):
            GeneralKnowledgePrompt.render(query="", language="en")

        with pytest.raises(ValueError, match="Query cannot be empty"):
            GeneralKnowledgePrompt.render(query="   ", language="en")

    def test_get_fallback_disclaimer_english(self):
        """Test disclaimer text in English."""
        disclaimer = GeneralKnowledgePrompt.get_fallback_disclaimer("en")
        assert 'general AI knowledge' in disclaimer
        assert 'not your specific documents' in disclaimer

    def test_get_fallback_disclaimer_spanish(self):
        """Test disclaimer text in Spanish."""
        disclaimer = GeneralKnowledgePrompt.get_fallback_disclaimer("es")
        assert 'conocimiento general' in disclaimer
        assert 'tus documentos específicos' in disclaimer


class TestFallbackResponseGeneration:
    """Test suite for fallback response generation"""

    @pytest.mark.asyncio
    async def test_generate_fallback_response_english_success(self, chat_service, mock_llm_service):
        """Test successful fallback response generation in English."""
        query = "What is the capital of Guatemala?"

        # Mock LLM streaming response (as async generator yielding strings)
        async def mock_stream():
            yield 'Guatemala'
            yield ' City'
            yield ' is the capital of Guatemala.'

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service._generate_fallback_response(
            query=query,
            language="en",
            fallback_reason=FallbackReason.NO_DOCUMENTS
        ):
            events.append(event)

        # Verify event sequence: metadata → content chunks → done
        assert len(events) == 5

        # Check metadata event
        assert events[0]['type'] == 'metadata'
        assert events[0]['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert events[0]['fallback_reason'] == FallbackReason.NO_DOCUMENTS.value
        assert events[0]['similarity_scores'] == []
        assert 'threshold_used' in events[0]

        # Check content events
        content_events = [e for e in events if e['type'] == 'content']
        assert len(content_events) == 3
        assert content_events[0]['delta'] == 'Guatemala'
        assert content_events[1]['delta'] == ' City'
        assert content_events[2]['delta'] == ' is the capital of Guatemala.'

        # Check done event
        assert events[-1]['type'] == 'done'
        assert events[-1]['citations_count'] == 0

        # Verify LLM service was called correctly
        mock_llm_service.generate_completion_stream.assert_called_once()
        call_args = mock_llm_service.generate_completion_stream.call_args
        assert call_args[1]['temperature'] == 0.7

    @pytest.mark.asyncio
    async def test_generate_fallback_response_spanish_success(self, chat_service, mock_llm_service):
        """Test successful fallback response generation in Spanish."""
        query = "¿Cuál es la capital de Guatemala?"

        # Mock LLM streaming response in Spanish
        async def mock_stream():
            yield 'La Ciudad'
            yield ' de Guatemala'
            yield ' es la capital.'

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service._generate_fallback_response(
            query=query,
            language="es",
            fallback_reason=FallbackReason.LOW_RELEVANCE
        ):
            events.append(event)

        # Verify metadata event has correct fallback reason
        assert events[0]['type'] == 'metadata'
        assert events[0]['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert events[0]['fallback_reason'] == FallbackReason.LOW_RELEVANCE.value

        # Verify content is in Spanish
        content_events = [e for e in events if e['type'] == 'content']
        assert len(content_events) == 3
        full_content = ''.join(e['delta'] for e in content_events)
        assert 'La Ciudad de Guatemala es la capital.' == full_content

    @pytest.mark.asyncio
    async def test_generate_fallback_response_llm_error(self, chat_service, mock_llm_service):
        """Test fallback response handles LLM errors gracefully."""
        query = "What is the capital of Guatemala?"

        # Mock LLM service raising exception
        mock_llm_service.generate_completion_stream.side_effect = Exception("OpenAI API error")

        events = []
        async for event in chat_service._generate_fallback_response(
            query=query,
            language="en",
            fallback_reason=FallbackReason.NO_DOCUMENTS
        ):
            events.append(event)

        # Should yield metadata + error event
        assert len(events) == 2
        assert events[0]['type'] == 'metadata'
        assert events[1]['type'] == 'error'
        assert events[1]['code'] == 'FALLBACK_GENERATION_ERROR'
        assert events[1]['message'] == 'Failed to generate fallback response'

    @pytest.mark.asyncio
    async def test_generate_fallback_response_empty_llm_response(self, chat_service, mock_llm_service):
        """Test fallback response handles empty LLM response."""
        query = "What is the capital of Guatemala?"

        # Mock empty LLM response
        async def mock_stream():
            return
            yield  # Empty generator

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service._generate_fallback_response(
            query=query,
            language="en",
            fallback_reason=FallbackReason.NO_DOCUMENTS
        ):
            events.append(event)

        # Should yield metadata + done events
        assert len(events) == 2
        assert events[0]['type'] == 'metadata'
        assert events[1]['type'] == 'done'
        assert events[1]['citations_count'] == 0

    @pytest.mark.asyncio
    async def test_generate_fallback_response_with_delta_filtering(self, chat_service, mock_llm_service):
        """Test that empty delta chunks are filtered out."""
        query = "What is the capital of Guatemala?"

        # Mock LLM response with empty deltas
        async def mock_stream():
            yield ''  # Should be filtered out
            yield 'Guatemala'
            yield ''  # Should be filtered out
            yield ' City'
            yield ''  # Should be filtered out (empty string is falsy)
            yield ' is the capital.'

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service._generate_fallback_response(
            query=query,
            language="en",
            fallback_reason=FallbackReason.NO_DOCUMENTS
        ):
            events.append(event)

        # Should only have non-empty content events
        content_events = [e for e in events if e['type'] == 'content']
        assert len(content_events) == 3
        assert content_events[0]['delta'] == 'Guatemala'
        assert content_events[1]['delta'] == ' City'
        assert content_events[2]['delta'] == ' is the capital.'