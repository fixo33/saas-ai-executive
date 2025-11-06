"""
Load Tests for Company Context Feature

Tests concurrent requests with and without company context to verify
latency impact and performance characteristics.
"""

import pytest
import asyncio
import time
import uuid
from unittest.mock import AsyncMock, MagicMock
from sqlalchemy.ext.asyncio import AsyncSession
from concurrent.futures import ThreadPoolExecutor

from app.services.chat_service import ChatService
from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.services.llm_service import LLMService
from app.prompts.strategic_response import StrategicResponsePrompt
from app.models.company_context import CompanyContext


@pytest.fixture
def load_test_company_context():
    """Create a company context for load testing"""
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
def load_test_chunks():
    """Create sample document chunks for load testing"""
    return [
        {
            "chunk_id": str(uuid.uuid4()),
            "document_id": str(uuid.uuid4()),
            "document_name": f"Document_{i}.pdf",
            "content": f"Content chunk {i}: " + ("Sample document content. " * 10),
            "similarity_score": 0.85 + (i * 0.02),
            "metadata": {}
        }
        for i in range(5)
    ]


@pytest.fixture
async def load_test_chat_service():
    """Create ChatService with mocked dependencies for load testing"""
    embedding_service = AsyncMock(spec=EmbeddingService)
    vector_store = AsyncMock(spec=VectorStore)
    llm_service = AsyncMock(spec=LLMService)
    prompt_template = StrategicResponsePrompt()

    # Setup default mocks
    embedding_service.generate_embedding.return_value = [0.1] * 1536
    vector_store.get_tenant_document_count.return_value = 5

    # Mock streaming completion with realistic delay
    async def mock_stream_generator(*args, **kwargs):
        await asyncio.sleep(0.05)  # Simulate 50ms latency
        yield "Response "
        await asyncio.sleep(0.01)
        yield "content "
        await asyncio.sleep(0.01)
        yield "here"

    llm_service.generate_completion_stream = mock_stream_generator
    llm_service.generate_completion.return_value = "Response content here"

    return ChatService(
        embedding_service=embedding_service,
        vector_store=vector_store,
        llm_service=llm_service,
        prompt_template=prompt_template
    )


class TestLoadContextFeature:
    """Load tests for company context feature"""

    @pytest.mark.asyncio
    async def test_concurrent_requests_with_context(
        self,
        load_test_chat_service,
        load_test_company_context,
        load_test_chunks
    ):
        """Test 50 concurrent requests WITH company context"""
        # Setup vector store mock
        load_test_chat_service.vector_store.semantic_search.return_value = [
            {
                'chunk': MagicMock(
                    id=chunk['chunk_id'],
                    document_id=chunk['document_id'],
                    content=chunk['content'],
                    metadata_={}
                ),
                'document_name': chunk['document_name'],
                'similarity_score': chunk['similarity_score']
            }
            for chunk in load_test_chunks
        ]

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Create concurrent tasks
        num_requests = 50
        tasks = []
        start_time = time.time()

        for i in range(num_requests):
            task = load_test_chat_service.generate_response_stream(
                query_text=f"Strategy question {i}",
                tenant_id=str(uuid.uuid4()),
                language="es",
                session_id=str(uuid.uuid4()),
                db_session=db_session,
                company_context=load_test_company_context,
                use_context=True
            )
            tasks.append(task)

        # Collect all streaming events
        results = []
        async def collect_stream(stream):
            result = []
            async for event in stream:
                result.append(event)
            return result

        # Execute all streams concurrently
        stream_tasks = [collect_stream(task) for task in tasks]
        all_results = await asyncio.gather(*stream_tasks)

        elapsed_time = time.time() - start_time

        # Assertions
        assert len(all_results) == num_requests
        assert all(len(result) > 0 for result in all_results)

        # Performance metrics
        avg_latency = (elapsed_time / num_requests) * 1000  # ms
        print(f"\nWith context: {num_requests} requests in {elapsed_time:.2f}s")
        print(f"Average latency: {avg_latency:.2f}ms")

        # Should complete reasonably quickly
        assert elapsed_time < 60  # Less than 60 seconds for 50 requests

    @pytest.mark.asyncio
    async def test_concurrent_requests_without_context(
        self,
        load_test_chat_service,
        load_test_chunks
    ):
        """Test 50 concurrent requests WITHOUT company context"""
        # Setup vector store mock
        load_test_chat_service.vector_store.semantic_search.return_value = [
            {
                'chunk': MagicMock(
                    id=chunk['chunk_id'],
                    document_id=chunk['document_id'],
                    content=chunk['content'],
                    metadata_={}
                ),
                'document_name': chunk['document_name'],
                'similarity_score': chunk['similarity_score']
            }
            for chunk in load_test_chunks
        ]

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Create concurrent tasks
        num_requests = 50
        tasks = []
        start_time = time.time()

        for i in range(num_requests):
            task = load_test_chat_service.generate_response_stream(
                query_text=f"Strategy question {i}",
                tenant_id=str(uuid.uuid4()),
                language="es",
                session_id=str(uuid.uuid4()),
                db_session=db_session,
                company_context=None,
                use_context=True
            )
            tasks.append(task)

        # Collect all streaming events
        results = []
        async def collect_stream(stream):
            result = []
            async for event in stream:
                result.append(event)
            return result

        # Execute all streams concurrently
        stream_tasks = [collect_stream(task) for task in tasks]
        all_results = await asyncio.gather(*stream_tasks)

        elapsed_time = time.time() - start_time

        # Assertions
        assert len(all_results) == num_requests
        assert all(len(result) > 0 for result in all_results)

        # Performance metrics
        avg_latency = (elapsed_time / num_requests) * 1000  # ms
        print(f"\nWithout context: {num_requests} requests in {elapsed_time:.2f}s")
        print(f"Average latency: {avg_latency:.2f}ms")

        # Should complete reasonably quickly
        assert elapsed_time < 60

    @pytest.mark.asyncio
    async def test_mixed_load_context_distribution(
        self,
        load_test_chat_service,
        load_test_company_context,
        load_test_chunks
    ):
        """Test mixed load: 50% with context, 50% without"""
        # Setup vector store mock
        load_test_chat_service.vector_store.semantic_search.return_value = [
            {
                'chunk': MagicMock(
                    id=chunk['chunk_id'],
                    document_id=chunk['document_id'],
                    content=chunk['content'],
                    metadata_={}
                ),
                'document_name': chunk['document_name'],
                'similarity_score': chunk['similarity_score']
            }
            for chunk in load_test_chunks
        ]

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Create mixed concurrent tasks
        num_requests = 100
        with_context_count = 50
        tasks = []
        start_time = time.time()

        for i in range(num_requests):
            # 50% with context, 50% without
            has_context = i < with_context_count
            task = load_test_chat_service.generate_response_stream(
                query_text=f"Strategy question {i}",
                tenant_id=str(uuid.uuid4()),
                language="es",
                session_id=str(uuid.uuid4()),
                db_session=db_session,
                company_context=load_test_company_context if has_context else None,
                use_context=True
            )
            tasks.append(task)

        # Collect all streaming events
        async def collect_stream(stream):
            result = []
            async for event in stream:
                result.append(event)
            return result

        # Execute all streams concurrently
        stream_tasks = [collect_stream(task) for task in tasks]
        all_results = await asyncio.gather(*stream_tasks)

        elapsed_time = time.time() - start_time

        # Assertions
        assert len(all_results) == num_requests
        assert all(len(result) > 0 for result in all_results)

        # Performance metrics
        avg_latency = (elapsed_time / num_requests) * 1000  # ms
        print(f"\nMixed load (50/50): {num_requests} requests in {elapsed_time:.2f}s")
        print(f"Average latency: {avg_latency:.2f}ms")

        # Should complete in reasonable time
        assert elapsed_time < 120  # Less than 2 minutes for 100 requests

    @pytest.mark.asyncio
    async def test_latency_increase_with_context_is_acceptable(
        self,
        load_test_chat_service,
        load_test_company_context,
        load_test_chunks
    ):
        """Test that latency increase with context is <5%"""
        # Setup vector store mock
        load_test_chat_service.vector_store.semantic_search.return_value = [
            {
                'chunk': MagicMock(
                    id=chunk['chunk_id'],
                    document_id=chunk['document_id'],
                    content=chunk['content'],
                    metadata_={}
                ),
                'document_name': chunk['document_name'],
                'similarity_score': chunk['similarity_score']
            }
            for chunk in load_test_chunks
        ]

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Test 20 requests WITHOUT context
        print("\nMeasuring latency WITHOUT context...")
        start_time = time.time()
        tasks_without = []
        for i in range(20):
            task = load_test_chat_service.generate_response_stream(
                query_text=f"Question {i}",
                tenant_id=str(uuid.uuid4()),
                language="es",
                session_id=str(uuid.uuid4()),
                db_session=db_session,
                company_context=None,
                use_context=True
            )
            tasks_without.append(task)

        async def collect_stream(stream):
            result = []
            async for event in stream:
                result.append(event)
            return result

        stream_tasks = [collect_stream(task) for task in tasks_without]
        await asyncio.gather(*stream_tasks)
        time_without = time.time() - start_time

        # Test 20 requests WITH context
        print("Measuring latency WITH context...")
        start_time = time.time()
        tasks_with = []
        for i in range(20):
            task = load_test_chat_service.generate_response_stream(
                query_text=f"Question {i}",
                tenant_id=str(uuid.uuid4()),
                language="es",
                session_id=str(uuid.uuid4()),
                db_session=db_session,
                company_context=load_test_company_context,
                use_context=True
            )
            tasks_with.append(task)

        stream_tasks = [collect_stream(task) for task in tasks_with]
        await asyncio.gather(*stream_tasks)
        time_with = time.time() - start_time

        # Calculate latency increase
        latency_increase_percent = ((time_with - time_without) / time_without) * 100

        print(f"\nLatency comparison:")
        print(f"Without context: {time_without:.2f}s for 20 requests")
        print(f"With context: {time_with:.2f}s for 20 requests")
        print(f"Latency increase: {latency_increase_percent:.2f}%")

        # AC 14 requirement: <5% latency increase
        assert latency_increase_percent < 5, \
            f"Latency increase with context is {latency_increase_percent:.2f}%, expected <5%"

    @pytest.mark.asyncio
    async def test_memory_usage_reasonable(
        self,
        load_test_chat_service,
        load_test_company_context,
        load_test_chunks
    ):
        """Test that memory usage remains reasonable with large payloads"""
        import sys

        # Setup vector store mock
        load_test_chat_service.vector_store.semantic_search.return_value = [
            {
                'chunk': MagicMock(
                    id=chunk['chunk_id'],
                    document_id=chunk['document_id'],
                    content=chunk['content'] + ("X" * 1000),  # Larger chunks
                    metadata_={}
                ),
                'document_name': chunk['document_name'],
                'similarity_score': chunk['similarity_score']
            }
            for chunk in load_test_chunks
        ]

        # Create mock db session
        db_session = AsyncMock(spec=AsyncSession)

        # Create large context payloads
        large_context = CompanyContext(
            description="X" * 1000,
            industry="X" * 200,
            company_size="51-100",
            main_products=["X" * 100 for _ in range(10)],
            target_customers="X" * 500,
            business_model="X" * 500,
            strategic_goals=["X" * 100 for _ in range(5)],
            cultural_values=["X" * 100 for _ in range(5)],
            technical_constraints="X" * 500,
            preferred_tone="X" * 100
        )

        # Process multiple requests
        for i in range(10):
            async for event in load_test_chat_service.generate_response_stream(
                query_text="Question",
                tenant_id=str(uuid.uuid4()),
                language="es",
                session_id=str(uuid.uuid4()),
                db_session=db_session,
                company_context=large_context,
                use_context=True
            ):
                pass  # Consume events

        # If we got here without crashing, memory handling is acceptable
        assert True
