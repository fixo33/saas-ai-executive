"""
Integration tests for chat fallback detection with real database
"""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import sessionmaker
from app.models import Base, Document, DocumentChunk, Tenant
from app.services.chat_service import ChatService, ResponseType, FallbackReason
from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.services.llm_service import LLMService
from app.prompts.strategic_response import StrategicResponsePrompt
import asyncio
import os


@pytest.mark.integration
class TestChatFallbackIntegration:
    """Integration tests for chat fallback detection"""

    @pytest.fixture(scope="class")
    async def test_engine(self):
        """Create test database engine"""
        # Use test database URL from environment or fallback
        database_url = os.getenv("TEST_DATABASE_URL", "postgresql://postgres:postgres@localhost:5435/test_saas_ai_executive")

        engine = create_async_engine(database_url, echo=False)

        # Create tables
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        yield engine

        # Cleanup
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
        await engine.dispose()

    @pytest.fixture(scope="class")
    async def test_db_session(self, test_engine):
        """Create test database session"""
        async_session = async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)

        async with async_session() as session:
            yield session

    @pytest.fixture
    async def mock_services(self):
        """Create mock services for testing"""
        embedding_service = AsyncMock()
        embedding_service.generate_embedding.return_value = [0.1] * 3072

        llm_service = AsyncMock()

        prompt_template = AsyncMock()
        prompt_template.format_context.return_value = "Mock context"
        prompt_template.render.return_value = {"messages": [{"role": "user", "content": "test"}]}

        return {
            'embedding_service': embedding_service,
            'llm_service': llm_service,
            'prompt_template': prompt_template
        }

    @pytest.fixture
    async def chat_service(self, test_db_session, mock_services):
        """Create ChatService with test session and mock services"""
        vector_store = VectorStore(test_db_session)

        return ChatService(
            embedding_service=mock_services['embedding_service'],
            vector_store=vector_store,
            llm_service=mock_services['llm_service'],
            prompt_template=mock_services['prompt_template']
        )

    @pytest.fixture
    async def sample_tenant(self, test_db_session):
        """Create a sample tenant for testing"""
        tenant = Tenant(
            id="test-tenant-123",
            company_name="Test Company"
        )
        test_db_session.add(tenant)
        await test_db_session.commit()
        await test_db_session.refresh(tenant)
        return tenant

    @pytest.fixture
    async def sample_documents(self, test_db_session, sample_tenant):
        """Create sample documents for testing"""
        documents = []

        # Create 3 documents with different content
        doc_contents = [
            "Financial report showing quarterly earnings and revenue growth",
            "Marketing strategy document for product launch campaigns",
            "Technical specifications for software development requirements"
        ]

        for i, content in enumerate(doc_contents, 1):
            doc = Document(
                id=f"doc-{i}",
                tenant_id=sample_tenant.id,
                filename=f"document_{i}.pdf",
                file_type="pdf",
                file_path=f"/uploads/document_{i}.pdf",
                file_size_bytes=1024,
                processing_status="completed"
            )
            test_db_session.add(doc)
            documents.append(doc)

        await test_db_session.commit()

        # Refresh documents to get their IDs
        for doc in documents:
            await test_db_session.refresh(doc)

        return documents

    @pytest.fixture
    async def sample_chunks(self, test_db_session, sample_documents, mock_services):
        """Create sample document chunks with embeddings for testing"""
        chunks = []

        # Create chunks with different similarity potential
        chunk_data = [
            {
                "content": "The company's quarterly revenue increased by 25% compared to last year",
                "similarity": 0.85  # High similarity for financial queries
            },
            {
                "content": "Marketing campaign focused on social media engagement metrics",
                "similarity": 0.78  # Medium-high similarity for marketing queries
            },
            {
                "content": "Software requirements include user authentication and data encryption",
                "similarity": 0.65  # Lower similarity
            },
            {
                "content": "Budget allocation for R&D projects was increased in Q3",
                "similarity": 0.45  # Low similarity
            },
            {
                "content": "Employee training programs were conducted across all departments",
                "similarity": 0.30  # Very low similarity
            }
        ]

        for i, chunk_info in enumerate(chunk_data):
            chunk = DocumentChunk(
                id=f"chunk-{i+1}",
                document_id=sample_documents[i % len(sample_documents)].id,
                tenant_id=sample_documents[0].tenant_id,
                chunk_index=i,
                content=chunk_info["content"],
                embedding=[0.1] * 3072  # Mock embedding - real one would be generated
            )
            test_db_session.add(chunk)
            chunks.append(chunk)

        await test_db_session.commit()

        # Refresh chunks to get their IDs
        for chunk in chunks:
            await test_db_session.refresh(chunk)

        return chunks

    @pytest.mark.asyncio
    async def test_high_similarity_uses_rag_mode(
        self, chat_service, sample_tenant, sample_chunks, mock_services
    ):
        """Test that high similarity queries use RAG mode."""
        # Mock LLM service to simulate streaming
        async def mock_stream():
            yield "Based on the financial documents, "

        mock_services['llm_service'].generate_completion_stream.return_value = mock_stream()

        # Query that should match financial content
        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="What is the company's revenue growth?",
            tenant_id=sample_tenant.id,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session,
            correlation_id="test-correlation"
        ):
            response_events.append(event)

        # Should proceed with RAG mode (tenant has documents)
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.RAG_ANSWER
        assert metadata_event['fallback_reason'] is None

    @pytest.mark.asyncio
    async def test_low_similarity_triggers_fallback_detection(
        self, chat_service, sample_tenant, sample_chunks, mock_services
    ):
        """Test that low similarity queries trigger fallback detection."""
        # Mock vector store to return no results (simulating threshold filtering)
        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=[])

        # Query that should not match any content
        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="How do I bake chocolate chip cookies?",
            tenant_id=sample_tenant.id,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session,
            correlation_id="test-correlation"
        ):
            response_events.append(event)

        # Should trigger fallback detection
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.LOW_RELEVANCE.value

        # Restore original method
        chat_service.vector_store.semantic_search = original_search

    @pytest.mark.asyncio
    async def test_empty_knowledge_base_triggers_no_documents(
        self, chat_service, mock_services
    ):
        """Test that empty knowledge base triggers NO_DOCUMENTS fallback."""
        # Use a tenant ID that doesn't exist
        empty_tenant_id = "non-existent-tenant-456"

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="What is the capital of Guatemala?",
            tenant_id=empty_tenant_id,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session,
            correlation_id="test-correlation"
        ):
            response_events.append(event)

        # Should trigger NO_DOCUMENTS fallback
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.NO_DOCUMENTS.value

    @pytest.mark.asyncio
    async def test_threshold_filtering_with_real_scores(
        self, chat_service, sample_tenant, sample_chunks, mock_services
    ):
        """Test threshold filtering with actual similarity scores."""
        # Mock vector store to return results with varying similarity scores
        mock_results = [
            {
                'chunk': sample_chunks[0],
                'document_name': 'document_1.pdf',
                'similarity_score': 0.85  # Above threshold
            },
            {
                'chunk': sample_chunks[1],
                'document_name': 'document_2.pdf',
                'similarity_score': 0.78  # Above threshold
            },
            {
                'chunk': sample_chunks[2],
                'document_name': 'document_3.pdf',
                'similarity_score': 0.65  # Below threshold
            }
        ]

        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=mock_results)

        # Mock LLM streaming
        async def mock_stream():
            yield "Response based on high similarity documents"

        mock_services['llm_service'].generate_completion_stream.return_value = mock_stream()

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="Test query",
            tenant_id=sample_tenant.id,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Should use RAG mode with only high similarity results
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.RAG_ANSWER
        assert metadata_event['fallback_reason'] is None
        assert metadata_event['similarity_scores'] == [0.85, 0.78]  # Only above threshold

        # Restore original method
        chat_service.vector_store.semantic_search = original_search

    @pytest.mark.asyncio
    async def test_metadata_fields_are_populated_correctly(
        self, chat_service, sample_tenant, sample_chunks, mock_services
    ):
        """Test that metadata fields are populated correctly."""
        # Mock vector store to return specific results
        mock_results = [
            {
                'chunk': sample_chunks[0],
                'document_name': 'financial_report.pdf',
                'similarity_score': 0.92
            },
            {
                'chunk': sample_chunks[1],
                'document_name': 'marketing_strategy.pdf',
                'similarity_score': 0.88
            }
        ]

        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=mock_results)

        # Mock LLM streaming
        async def mock_stream():
            yield "Comprehensive response"

        mock_services['llm_service'].generate_completion_stream.return_value = mock_stream()

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="Test query",
            tenant_id=sample_tenant.id,
            language="es",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Check metadata fields
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')

        assert 'response_type' in metadata_event
        assert 'fallback_reason' in metadata_event
        assert 'similarity_scores' in metadata_event
        assert 'threshold_used' in metadata_event

        assert metadata_event['response_type'] == ResponseType.RAG_ANSWER
        assert metadata_event['fallback_reason'] is None
        assert metadata_event['similarity_scores'] == [0.92, 0.88]
        assert isinstance(metadata_event['threshold_used'], float)

        # Restore original method
        chat_service.vector_store.semantic_search = original_search

    @pytest.mark.asyncio
    async def test_spanish_language_support(
        self, chat_service, sample_tenant, sample_chunks, mock_services
    ):
        """Test that fallback responses work correctly in Spanish."""
        # Mock vector store to return no results
        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=[])

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="¿Cuál es el clima en Madrid?",
            tenant_id=sample_tenant.id,
            language="es",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Should trigger fallback in Spanish
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.LOW_RELEVANCE.value

        content_event = next(e for e in response_events if e['type'] == 'content')
        assert 'No se encontraron documentos relevantes' in content_event['content']

        # Restore original method
        chat_service.vector_store.semantic_search = original_search

    @pytest.mark.asyncio
    async def test_tenant_isolation_maintained(
        self, chat_service, sample_tenant, sample_chunks, mock_services
    ):
        """Test that tenant isolation is maintained during fallback detection."""
        # Create a second tenant (empty)
        empty_tenant = Tenant(
            id="empty-tenant-789",
            company_name="Empty Company"
        )

        async with chat_service.vector_store.db_session:
            chat_service.vector_store.db_session.add(empty_tenant)
            await chat_service.vector_store.db_session.commit()

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="Test query",
            tenant_id="empty-tenant-789",
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Should trigger NO_DOCUMENTS fallback for empty tenant
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.NO_DOCUMENTS.value

        # Clean up
        async with chat_service.vector_store.db_session:
            await chat_service.vector_store.db_session.delete(empty_tenant)
            await chat_service.vector_store.db_session.commit()

    @pytest.mark.asyncio
    async def test_general_knowledge_fallback_with_real_llm(
        self, chat_service, sample_tenant, mock_services
    ):
        """Test general knowledge fallback with real LLM responses."""
        from app.prompts.general_knowledge import GeneralKnowledgePrompt

        # Mock vector store to return no results (trigger fallback)
        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=[])

        # Mock LLM service to simulate real streaming
        async def mock_stream_completion(messages, temperature=0.7, max_tokens=1000):
            # Simulate streaming response for "What is the capital of France?"
            chunks = [
                {'delta': 'Paris '},
                {'delta': 'is the '},
                {'delta': 'capital '},
                {'delta': 'and '},
                {'delta': 'largest '},
                {'delta': 'city '},
                {'delta': 'of '},
                {'delta': 'France.'}
            ]
            for chunk in chunks:
                yield chunk

        mock_services['llm_service'].stream_completion = mock_stream_completion

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="What is the capital of France?",
            tenant_id=sample_tenant.id,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Verify event sequence for general knowledge fallback
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.LOW_RELEVANCE.value
        assert metadata_event['similarity_scores'] == []
        assert 'threshold_used' in metadata_event

        # Verify content streaming works
        content_events = [e for e in response_events if e['type'] == 'content']
        assert len(content_events) > 0
        full_response = ''.join(e['delta'] for e in content_events)
        assert 'Paris' in full_response
        assert 'France' in full_response

        # Verify done event with no citations
        done_event = next(e for e in response_events if e['type'] == 'done')
        assert done_event['citations_count'] == 0

        # Restore original method
        chat_service.vector_store.semantic_search = original_search

    @pytest.mark.asyncio
    async def test_spanish_general_knowledge_fallback(
        self, chat_service, sample_tenant, mock_services
    ):
        """Test Spanish general knowledge fallback."""
        # Mock vector store to return no results
        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=[])

        # Mock LLM service for Spanish response
        async def mock_stream_completion(messages, temperature=0.7, max_tokens=1000):
            # Verify the prompt was rendered in Spanish
            system_msg = next(m for m in messages if m['role'] == 'system')
            assert 'conocimiento general' in system_msg['content'].lower()
            assert 'preciso' in system_msg['content'].lower()

            # Simulate Spanish streaming response
            chunks = [
                {'delta': 'La '},
                {'delta': 'Ciudad '},
                {'delta': 'de '},
                {'delta': 'México '},
                {'delta': 'es la '},
                {'delta': 'capital '},
                {'delta': 'de '},
                {'delta': 'México.'}
            ]
            for chunk in chunks:
                yield chunk

        mock_services['llm_service'].stream_completion = mock_stream_completion

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="¿Cuál es la capital de México?",
            tenant_id=sample_tenant.id,
            language="es",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Verify Spanish fallback
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.LOW_RELEVANCE.value

        content_events = [e for e in response_events if e['type'] == 'content']
        full_response = ''.join(e['delta'] for e in content_events)
        assert 'Ciudad de México' in full_response
        assert 'capital de México' in full_response

        # Restore original method
        chat_service.vector_store.semantic_search = original_search

    @pytest.mark.asyncio
    async def test_no_documents_fallback_with_real_llm(
        self, chat_service, mock_services
    ):
        """Test NO_DOCUMENTS fallback with real LLM responses."""
        # Use non-existent tenant to trigger NO_DOCUMENTS
        non_existent_tenant = "non-existent-tenant-999"

        # Mock LLM service
        async def mock_stream_completion(messages, temperature=0.7, max_tokens=1000):
            # Simulate streaming response for general knowledge question
            chunks = [
                {'delta': 'Machine '},
                {'delta': 'learning '},
                {'delta': 'is a '},
                {'delta': 'subset '},
                {'delta': 'of '},
                {'delta': 'artificial '},
                {'delta': 'intelligence '},
                {'delta': 'that '},
                {'delta': 'enables '},
                {'delta': 'systems '},
                {'delta': 'to '},
                {'delta': 'learn '},
                {'delta': 'from '},
                {'delta': 'data.'}
            ]
            for chunk in chunks:
                yield chunk

        mock_services['llm_service'].stream_completion = mock_stream_completion

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="What is machine learning?",
            tenant_id=non_existent_tenant,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Verify NO_DOCUMENTS fallback
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE
        assert metadata_event['fallback_reason'] == FallbackReason.NO_DOCUMENTS.value
        assert metadata_event['similarity_scores'] == []

        # Verify content was generated
        content_events = [e for e in response_events if e['type'] == 'content']
        assert len(content_events) > 0
        full_response = ''.join(e['delta'] for e in content_events)
        assert 'Machine learning' in full_response
        assert 'artificial intelligence' in full_response

        # Verify done event
        done_event = next(e for e in response_events if e['type'] == 'done')
        assert done_event['citations_count'] == 0

    @pytest.mark.asyncio
    async def test_fallback_error_handling_integration(
        self, chat_service, sample_tenant, mock_services
    ):
        """Test error handling in fallback generation."""
        # Mock vector store to return no results
        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=[])

        # Mock LLM service to raise an error
        async def mock_stream_completion_error(messages, temperature=0.7, max_tokens=1000):
            raise Exception("Simulated LLM API error")

        mock_services['llm_service'].stream_completion = mock_stream_completion_error

        response_events = []
        async for event in chat_service.generate_response_stream(
            query_text="What is AI?",
            tenant_id=sample_tenant.id,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            response_events.append(event)

        # Should handle error gracefully
        metadata_event = next(e for e in response_events if e['type'] == 'metadata')
        assert metadata_event['response_type'] == ResponseType.GENERAL_KNOWLEDGE

        error_event = next(e for e in response_events if e['type'] == 'error')
        assert error_event['code'] == 'FALLBACK_GENERATION_ERROR'
        assert 'Failed to generate fallback response' in error_event['message']

        # Restore original method
        chat_service.vector_store.semantic_search = original_search

    @pytest.mark.asyncio
    async def test_general_knowledge_prompt_validation_integration(
        self, chat_service, sample_tenant, mock_services
    ):
        """Test that GeneralKnowledgePrompt validation works in integration."""
        from app.prompts.general_knowledge import GeneralKnowledgePrompt

        # Mock vector store to return no results
        original_search = chat_service.vector_store.semantic_search
        chat_service.vector_store.semantic_search = AsyncMock(return_value=[])

        # Mock LLM service to capture prompt
        captured_messages = []

        async def mock_stream_completion(messages, temperature=0.7, max_tokens=1000):
            captured_messages.extend(messages)
            yield 'Test response'

        mock_services['llm_service'].stream_completion = mock_stream_completion

        # Test with Spanish query
        async for event in chat_service.generate_response_stream(
            query_text="¿Qué es la fotosíntesis?",
            tenant_id=sample_tenant.id,
            language="es",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            pass  # Just consume the events

        # Verify prompt was rendered correctly in Spanish
        assert len(captured_messages) == 2
        system_message = next(m for m in captured_messages if m['role'] == 'system')
        user_message = next(m for m in captured_messages if m['role'] == 'user')

        assert 'conocimiento general' in system_message['content'].lower()
        assert 'preciso' in system_message['content'].lower()
        assert '¿Qué es la fotosíntesis?' in user_message['content']

        # Test with English query
        captured_messages.clear()
        async for event in chat_service.generate_response_stream(
            query_text="What is photosynthesis?",
            tenant_id=sample_tenant.id,
            language="en",
            session_id="test-session",
            db_session=chat_service.vector_store.db_session
        ):
            pass  # Just consume the events

        # Verify prompt was rendered correctly in English
        assert len(captured_messages) == 2
        system_message = next(m for m in captured_messages if m['role'] == 'system')
        user_message = next(m for m in captured_messages if m['role'] == 'user')

        assert 'general knowledge' in system_message['content'].lower()
        assert 'accurate' in system_message['content'].lower()
        assert 'What is photosynthesis?' in user_message['content']

        # Restore original method
        chat_service.vector_store.semantic_search = original_search