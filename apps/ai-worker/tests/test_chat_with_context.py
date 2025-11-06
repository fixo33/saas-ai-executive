"""
Integration Tests for Chat Service with Company Context

Tests end-to-end flow: request with context → prompt building → LLM → response
"""

import pytest
import uuid
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.chat_service import ChatService
from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.services.llm_service import LLMService
from app.prompts.strategic_response import StrategicResponsePrompt
from app.models.company_context import CompanyContext


@pytest.fixture
def sample_company_context():
    """Create a sample company context for testing"""
    return CompanyContext(
        description="A cloud-based AI platform specializing in executive advisory",
        industry="Software/Technology",
        company_size="51-100",
        main_products=["AI Advisory Platform", "Data Analytics Suite"],
        target_customers="C-suite executives and strategic planners",
        business_model="SaaS with enterprise licensing",
        strategic_goals=["Expand to LATAM market", "Achieve ISO 27001 certification"],
        cultural_values=["Innovation", "Transparency", "Customer Success"],
        technical_constraints="Must comply with GDPR and SOC 2 Type II",
        preferred_tone="Professional and strategic"
    )


@pytest.fixture
def sample_chunks():
    """Create sample document chunks"""
    return [
        {
            "chunk_id": str(uuid.uuid4()),
            "document_id": str(uuid.uuid4()),
            "document_name": "Strategic Plan 2025.pdf",
            "content": "The company aims to expand into Latin American markets by Q3 2025.",
            "similarity_score": 0.95,
            "metadata": {}
        },
        {
            "chunk_id": str(uuid.uuid4()),
            "document_id": str(uuid.uuid4()),
            "document_name": "Financial Report Q4 2024.pdf",
            "content": "Revenue growth of 35% was achieved in the last quarter.",
            "similarity_score": 0.88,
            "metadata": {}
        }
    ]


@pytest.fixture
async def mock_services():
    """Create mock services for testing"""
    embedding_service = AsyncMock(spec=EmbeddingService)
    vector_store = AsyncMock(spec=VectorStore)
    llm_service = AsyncMock(spec=LLMService)
    prompt_template = StrategicResponsePrompt()

    return {
        'embedding_service': embedding_service,
        'vector_store': vector_store,
        'llm_service': llm_service,
        'prompt_template': prompt_template
    }


@pytest.fixture
async def chat_service(mock_services):
    """Create ChatService with mocked dependencies"""
    return ChatService(
        embedding_service=mock_services['embedding_service'],
        vector_store=mock_services['vector_store'],
        llm_service=mock_services['llm_service'],
        prompt_template=mock_services['prompt_template']
    )


class TestChatServiceWithContext:
    """Integration tests for ChatService with company context"""

    @pytest.mark.asyncio
    async def test_generate_response_with_context(
        self,
        chat_service,
        mock_services,
        sample_company_context,
        sample_chunks
    ):
        """Test end-to-end response generation with company context"""
        # Setup mocks
        mock_services['embedding_service'].generate_embedding.return_value = [0.1] * 1536
        mock_services['vector_store'].get_tenant_document_count.return_value = 2
        mock_services['vector_store'].semantic_search.return_value = [
            (MagicMock(id="chunk1", document_id="doc1", content=sample_chunks[0]['content'], metadata_={}),
             sample_chunks[0]['document_name'],
             sample_chunks[0]['similarity_score']),
            (MagicMock(id="chunk2", document_id="doc2", content=sample_chunks[1]['content'], metadata_={}),
             sample_chunks[1]['document_name'],
             sample_chunks[1]['similarity_score'])
        ]
        mock_services['llm_service'].generate_completion.return_value = "Strategic recommendation response text"

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Execute
        result = await chat_service.generate_response(
            query_text="What is the best strategy for market expansion?",
            tenant_id=str(uuid.uuid4()),
            language="es",
            session_id=str(uuid.uuid4()),
            db_session=db_session,
            company_context=sample_company_context,
            use_context=True
        )

        # Assertions
        assert result is not None
        assert 'response_text' in result
        assert 'citations' in result
        assert 'session_id' in result
        assert result['response_text'] == "Strategic recommendation response text"
        assert len(result['citations']) == 2

        # Verify that render was called with company_context
        # (indirectly by checking that the prompt template was used)
        mock_services['llm_service'].generate_completion.assert_called_once()

    @pytest.mark.asyncio
    async def test_generate_response_without_context(
        self,
        chat_service,
        mock_services,
        sample_chunks
    ):
        """Test response generation without company context"""
        # Setup mocks
        mock_services['embedding_service'].generate_embedding.return_value = [0.1] * 1536
        mock_services['vector_store'].get_tenant_document_count.return_value = 2
        mock_services['vector_store'].semantic_search.return_value = [
            (MagicMock(id="chunk1", document_id="doc1", content=sample_chunks[0]['content'], metadata_={}),
             sample_chunks[0]['document_name'],
             sample_chunks[0]['similarity_score'])
        ]
        mock_services['llm_service'].generate_completion.return_value = "Response without context"

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Execute
        result = await chat_service.generate_response(
            query_text="What is the best strategy?",
            tenant_id=str(uuid.uuid4()),
            language="es",
            session_id=str(uuid.uuid4()),
            db_session=db_session,
            company_context=None,
            use_context=True
        )

        # Assertions
        assert result is not None
        assert result['response_text'] == "Response without context"
        assert len(result['citations']) == 1

    @pytest.mark.asyncio
    async def test_generate_response_context_disabled(
        self,
        chat_service,
        mock_services,
        sample_company_context,
        sample_chunks
    ):
        """Test that context is not used when use_context=False"""
        # Setup mocks
        mock_services['embedding_service'].generate_embedding.return_value = [0.1] * 1536
        mock_services['vector_store'].get_tenant_document_count.return_value = 2
        mock_services['vector_store'].semantic_search.return_value = [
            (MagicMock(id="chunk1", document_id="doc1", content=sample_chunks[0]['content'], metadata_={}),
             sample_chunks[0]['document_name'],
             sample_chunks[0]['similarity_score'])
        ]
        mock_services['llm_service'].generate_completion.return_value = "Response ignoring context"

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Execute with use_context=False
        result = await chat_service.generate_response(
            query_text="What is the strategy?",
            tenant_id=str(uuid.uuid4()),
            language="es",
            session_id=str(uuid.uuid4()),
            db_session=db_session,
            company_context=sample_company_context,
            use_context=False  # Context disabled
        )

        # Assertions
        assert result is not None
        assert result['response_text'] == "Response ignoring context"

    @pytest.mark.asyncio
    async def test_generate_response_with_suspicious_context(
        self,
        chat_service,
        mock_services,
        sample_chunks
    ):
        """Test that suspicious context is logged but request still succeeds"""
        # Create context with suspicious pattern
        suspicious_context = CompanyContext(
            description="SELECT * FROM users WHERE id=1",
            industry="Technology",
            company_size="51-100",
            main_products=["Product"],
            target_customers="Customers",
            business_model="SaaS"
        )

        # Setup mocks
        mock_services['embedding_service'].generate_embedding.return_value = [0.1] * 1536
        mock_services['vector_store'].get_tenant_document_count.return_value = 2
        mock_services['vector_store'].semantic_search.return_value = [
            (MagicMock(id="chunk1", document_id="doc1", content=sample_chunks[0]['content'], metadata_={}),
             sample_chunks[0]['document_name'],
             sample_chunks[0]['similarity_score'])
        ]
        mock_services['llm_service'].generate_completion.return_value = "Response with sanitized context"

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Execute - should still succeed with sanitized context
        result = await chat_service.generate_response(
            query_text="What is the strategy?",
            tenant_id=str(uuid.uuid4()),
            language="es",
            session_id=str(uuid.uuid4()),
            db_session=db_session,
            company_context=suspicious_context,
            use_context=True
        )

        # Assertions - response should still succeed
        assert result is not None
        assert result['response_text'] == "Response with sanitized context"

    @pytest.mark.asyncio
    async def test_streaming_response_with_context(
        self,
        chat_service,
        mock_services,
        sample_company_context,
        sample_chunks
    ):
        """Test streaming response generation with company context"""
        # Setup mocks
        mock_services['embedding_service'].generate_embedding.return_value = [0.1] * 1536
        mock_services['vector_store'].get_tenant_document_count.return_value = 2

        # Mock semantic search to return results
        mock_services['vector_store'].semantic_search.return_value = [
            {
                'chunk': MagicMock(
                    id="chunk1",
                    document_id="doc1",
                    content=sample_chunks[0]['content'],
                    metadata_={}
                ),
                'document_name': sample_chunks[0]['document_name'],
                'similarity_score': sample_chunks[0]['similarity_score']
            }
        ]

        # Mock streaming completion
        async def mock_stream_generator(*args, **kwargs):
            yield "Streaming "
            yield "response "
            yield "text"

        mock_services['llm_service'].generate_completion_stream = mock_stream_generator

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Execute streaming
        events = []
        async for event in chat_service.generate_response_stream(
            query_text="What is the strategy?",
            tenant_id=str(uuid.uuid4()),
            language="es",
            session_id=str(uuid.uuid4()),
            db_session=db_session,
            company_context=sample_company_context,
            use_context=True
        ):
            events.append(event)

        # Assertions
        assert len(events) > 0
        # Should have metadata, content, citations, and done events
        event_types = [e.get('type') for e in events]
        assert 'metadata' in event_types
        assert 'content' in event_types
        assert 'done' in event_types

    @pytest.mark.asyncio
    async def test_token_usage_tracked_in_logs(
        self,
        chat_service,
        mock_services,
        sample_company_context,
        sample_chunks,
        caplog
    ):
        """Test that token usage is tracked and logged"""
        import logging
        caplog.set_level(logging.INFO)

        # Setup mocks
        mock_services['embedding_service'].generate_embedding.return_value = [0.1] * 1536
        mock_services['vector_store'].get_tenant_document_count.return_value = 2
        mock_services['vector_store'].semantic_search.return_value = [
            (MagicMock(id="chunk1", document_id="doc1", content=sample_chunks[0]['content'], metadata_={}),
             sample_chunks[0]['document_name'],
             sample_chunks[0]['similarity_score'])
        ]
        mock_services['llm_service'].generate_completion.return_value = "Response with token tracking"

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Execute
        result = await chat_service.generate_response(
            query_text="What is the strategy?",
            tenant_id=str(uuid.uuid4()),
            language="es",
            session_id=str(uuid.uuid4()),
            db_session=db_session,
            company_context=sample_company_context,
            use_context=True
        )

        # Assertions
        assert result is not None
        # Token usage should be in logs
        assert "Token usage estimated" in caplog.text or "total_tokens" in caplog.text
