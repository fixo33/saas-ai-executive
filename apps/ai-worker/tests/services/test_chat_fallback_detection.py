"""
Unit tests for ChatService fallback detection functionality
"""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.chat_service import ChatService, ResponseType, FallbackReason
from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.services.llm_service import LLMService
from app.prompts.strategic_response import StrategicResponsePrompt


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
    store.semantic_search.return_value = [
        {
            'chunk': MagicMock(id='chunk-1'),
            'document_name': 'doc1.pdf',
            'similarity_score': 0.85
        },
        {
            'chunk': MagicMock(id='chunk-2'),
            'document_name': 'doc2.pdf',
            'similarity_score': 0.78
        }
    ]
    return store


@pytest.fixture
def mock_llm_service():
    """Create a mock LLM service"""
    service = AsyncMock(spec=LLMService)
    return service


@pytest.fixture
def mock_prompt_template():
    """Create a mock prompt template"""
    template = AsyncMock(spec=StrategicResponsePrompt)
    template.format_context.return_value = "Mock context"
    template.render.return_value = {"messages": [{"role": "user", "content": "test"}]}
    return template


@pytest.fixture
def mock_db_session():
    """Create a mock database session"""
    return AsyncMock(spec=AsyncSession)


@pytest.fixture
def chat_service(mock_embedding_service, mock_vector_store, mock_llm_service, mock_prompt_template):
    """Create ChatService instance with mocked dependencies"""
    return ChatService(
        embedding_service=mock_embedding_service,
        vector_store=mock_vector_store,
        llm_service=mock_llm_service,
        prompt_template=mock_prompt_template
    )


class TestChatFallbackDetection:
    """Test ChatService fallback detection functionality"""

    @pytest.mark.asyncio
    async def test_count_tenant_documents_success(
        self, chat_service, mock_vector_store
    ):
        """Test successful tenant document counting."""
        mock_vector_store.get_tenant_document_count.return_value = 10

        count = await chat_service._count_tenant_documents("test-tenant", MagicMock())

        assert count == 10
        mock_vector_store.get_tenant_document_count.assert_called_once_with("test-tenant")

    @pytest.mark.asyncio
    async def test_count_tenant_documents_error_handling(
        self, chat_service, mock_vector_store
    ):
        """Test error handling in tenant document counting."""
        mock_vector_store.get_tenant_document_count.side_effect = Exception("Database error")

        count = await chat_service._count_tenant_documents("test-tenant", MagicMock())

        assert count == 0  # Should return 0 on error

    @pytest.mark.asyncio
    async def test_fallback_response_no_documents(
        self, chat_service, mock_llm_service
    ):
        """Test fallback response generation for NO_DOCUMENTS scenario."""
        # Mock LLM streaming response
        async def mock_stream():
            yield 'Paris'
            yield ' is the capital of France.'

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service._generate_fallback_response(
            query="What is the capital of France?",
            language="en",
            fallback_reason=FallbackReason.NO_DOCUMENTS
        ):
            events.append(event)

        # Should yield exactly 4 events: metadata, content chunks, done
        assert len(events) == 4

        # Check metadata event
        metadata_event = events[0]
        assert metadata_event['type'] == 'metadata'
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.NO_DOCUMENTS.value
        assert metadata_event['similarity_scores'] == []

        # Check content events (should have 2 chunks)
        content_events = [e for e in events if e['type'] == 'content']
        assert len(content_events) == 2
        assert content_events[0]['delta'] == 'Paris'
        assert content_events[1]['delta'] == ' is the capital of France.'

        # Check done event
        done_event = events[-1]
        assert done_event['type'] == 'done'
        assert done_event['citations_count'] == 0

    @pytest.mark.asyncio
    async def test_fallback_response_low_relevance(
        self, chat_service, mock_llm_service
    ):
        """Test fallback response generation for LOW_RELEVANCE scenario."""
        # Mock LLM streaming response in Spanish
        async def mock_stream():
            yield 'Para hornear un pastel, '
            yield 'necesitas harina, azúcar y huevos.'

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service._generate_fallback_response(
            query="How do I bake a cake?",
            language="es",
            fallback_reason=FallbackReason.LOW_RELEVANCE
        ):
            events.append(event)

        # Check metadata event has correct fallback reason
        metadata_event = events[0]
        assert metadata_event['fallback_reason'] == FallbackReason.LOW_RELEVANCE.value

        # Check content is in Spanish and uses delta format
        content_events = [e for e in events if e['type'] == 'content']
        assert len(content_events) == 2
        assert content_events[0]['delta'] == 'Para hornear un pastel, '
        assert content_events[1]['delta'] == 'necesitas harina, azúcar y huevos.'

        # Check done event
        done_event = events[-1]
        assert done_event['type'] == 'done'
        assert done_event['citations_count'] == 0

    @pytest.mark.asyncio
    async def test_streaming_response_triggers_no_documents_fallback(
        self, chat_service, mock_vector_store, mock_db_session
    ):
        """Test that streaming triggers NO_DOCUMENTS fallback when tenant has no documents."""
        # Mock tenant has no documents
        mock_vector_store.get_tenant_document_count.return_value = 0

        events = []
        async for event in chat_service.generate_response_stream(
            query_text="Test query",
            tenant_id="empty-tenant",
            language="en",
            session_id="test-session",
            db_session=mock_db_session,
            correlation_id="test-correlation"
        ):
            events.append(event)

        # Should not proceed to embedding generation
        mock_vector_store.get_tenant_document_count.assert_called_once()

        # Should trigger fallback response
        assert any(event['type'] == 'metadata' for event in events)
        metadata_event = next(e for e in events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.NO_DOCUMENTS.value

    @pytest.mark.asyncio
    async def test_streaming_response_triggers_low_relevance_fallback(
        self, chat_service, mock_vector_store, mock_embedding_service, mock_db_session
    ):
        """Test that streaming triggers LOW_RELEVANCE fallback when no results pass threshold."""
        # Mock tenant has documents
        mock_vector_store.get_tenant_document_count.return_value = 5

        # Mock embedding generation
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        # Mock semantic search returns empty list (all filtered by threshold)
        mock_vector_store.semantic_search.return_value = []

        events = []
        async for event in chat_service.generate_response_stream(
            query_text="Unrelated query",
            tenant_id="test-tenant",
            language="en",
            session_id="test-session",
            db_session=mock_db_session,
            correlation_id="test-correlation"
        ):
            events.append(event)

        # Should proceed through document count and embedding generation
        mock_vector_store.get_tenant_document_count.assert_called_once()
        mock_embedding_service.generate_embedding.assert_called_once()
        mock_vector_store.semantic_search.assert_called_once_with(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=5,
            threshold=0.7  # Default threshold
        )

        # Should trigger fallback response
        metadata_event = next(e for e in events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.LOW_RELEVANCE.value
        assert metadata_event['threshold_used'] == 0.7

    @pytest.mark.asyncio
    async def test_streaming_response_proceeds_with_rag_mode(
        self, chat_service, mock_vector_store, mock_embedding_service, mock_llm_service, mock_db_session
    ):
        """Test that streaming proceeds with RAG mode when results pass threshold."""
        # Mock tenant has documents
        mock_vector_store.get_tenant_document_count.return_value = 5

        # Mock embedding generation
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        # Mock semantic search returns results above threshold
        mock_vector_store.semantic_search.return_value = [
            {
                'chunk': MagicMock(id='chunk-1', content='Test content 1', metadata_={}),
                'document_name': 'doc1.pdf',
                'similarity_score': 0.85
            },
            {
                'chunk': MagicMock(id='chunk-2', content='Test content 2', metadata_={}),
                'document_name': 'doc2.pdf',
                'similarity_score': 0.78
            }
        ]

        # Mock LLM streaming
        async def mock_stream():
            yield "Hello"
            yield " world"

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service.generate_response_stream(
            query_text="Related query",
            tenant_id="test-tenant",
            language="en",
            session_id="test-session",
            db_session=mock_db_session,
            correlation_id="test-correlation"
        ):
            events.append(event)

        # Should proceed through entire pipeline
        mock_vector_store.get_tenant_document_count.assert_called_once()
        mock_embedding_service.generate_embedding.assert_called_once()
        mock_vector_store.semantic_search.assert_called_once()
        mock_llm_service.generate_completion_stream.assert_called_once()

        # Should include RAG metadata
        metadata_event = next(e for e in events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.RAG_ANSWER
        assert metadata_event['fallback_reason'] is None
        assert metadata_event['similarity_scores'] == [0.85, 0.78]
        assert metadata_event['threshold_used'] == 0.7

        # Should include content streaming events
        content_events = [e for e in events if e['type'] == 'content']
        assert len(content_events) > 0

    @pytest.mark.asyncio
    async def test_fallback_detection_respects_config_threshold(
        self, chat_service, mock_vector_store, mock_embedding_service, mock_db_session
    ):
        """Test that fallback detection uses configured threshold."""
        # Mock tenant has documents
        mock_vector_store.get_tenant_document_count.return_value = 5

        # Mock embedding generation
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        # Mock semantic search returns empty list
        mock_vector_store.semantic_search.return_value = []

        with patch('app.services.chat_service.config') as mock_config:
            mock_config.SIMILARITY_THRESHOLD = 0.9

            events = []
            async for event in chat_service.generate_response_stream(
                query_text="Test query",
                tenant_id="test-tenant",
                language="en",
                session_id="test-session",
                db_session=mock_db_session
            ):
                events.append(event)

            # Should use configured threshold
            mock_vector_store.semantic_search.assert_called_once_with(
                query_embedding=[0.1] * 3072,
                tenant_id="test-tenant",
                top_k=5,
                threshold=0.9  # Configured threshold
            )

            metadata_event = next(e for e in events if e['type'] == 'metadata')
            assert metadata_event['threshold_used'] == 0.9

    @pytest.mark.asyncio
    async def test_search_results_processing_handles_new_format(
        self, chat_service, mock_vector_store, mock_embedding_service, mock_llm_service, mock_db_session
    ):
        """Test that search results are processed correctly with new SearchResult format."""
        # Mock tenant has documents
        mock_vector_store.get_tenant_document_count.return_value = 5

        # Mock embedding generation
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        # Mock semantic search returns SearchResult format
        mock_chunk = MagicMock()
        mock_chunk.id = 'test-chunk-id'
        mock_chunk.document_id = 'test-doc-id'
        mock_chunk.content = 'Test content'
        mock_chunk.metadata_ = {'page': 1}

        mock_vector_store.semantic_search.return_value = [
            {
                'chunk': mock_chunk,
                'document_name': 'test.pdf',
                'similarity_score': 0.85
            }
        ]

        # Mock LLM streaming
        async def mock_stream():
            yield "Response"

        mock_llm_service.generate_completion_stream.return_value = mock_stream()

        events = []
        async for event in chat_service.generate_response_stream(
            query_text="Test query",
            tenant_id="test-tenant",
            language="en",
            session_id="test-session",
            db_session=mock_db_session
        ):
            events.append(event)

        # Should successfully process SearchResult format
        metadata_event = next(e for e in events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.RAG_ANSWER
        assert metadata_event['similarity_scores'] == [0.85]

    @pytest.mark.asyncio
    async def test_error_handling_during_document_count_check(
        self, chat_service, mock_vector_store, mock_db_session
    ):
        """Test error handling during tenant document count check."""
        # Mock document count check to raise an exception
        mock_vector_store.get_tenant_document_count.side_effect = Exception("Database error")

        events = []
        async for event in chat_service.generate_response_stream(
            query_text="Test query",
            tenant_id="test-tenant",
            language="en",
            session_id="test-session",
            db_session=mock_db_session
        ):
            events.append(event)

        # Should handle error gracefully and proceed with fallback
        metadata_event = next(e for e in events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.NO_DOCUMENTS.value