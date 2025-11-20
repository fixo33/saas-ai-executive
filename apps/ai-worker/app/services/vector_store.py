"""
Vector Store Service for Semantic Search

This service handles semantic similarity search using pgvector and PostgreSQL.
It performs cosine similarity search on document chunks filtered by tenant_id.
"""

import logging
from typing import List, Tuple, Optional, TypedDict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.sql import text
from pgvector.sqlalchemy import Vector
from app.models import DocumentChunk, Document, DocumentGroupMembership


class SearchResult(TypedDict):
    """Search result with similarity score"""
    chunk: DocumentChunk
    document_name: str
    similarity_score: float

# Configure logging
logger = logging.getLogger(__name__)


class VectorStore:
    """Service for performing semantic search using pgvector"""

    def __init__(self, db_session: AsyncSession):
        """
        Initialize VectorStore with database session

        Args:
            db_session: Async SQLAlchemy session
        """
        self.db_session = db_session
        logger.info("VectorStore initialized with database session")

    async def semantic_search(
        self,
        query_embedding: List[float],
        tenant_id: str,
        top_k: int = 5,
        threshold: Optional[float] = 0.3,
        group_ids: Optional[List[str]] = None
    ) -> List[SearchResult]:
        """
        Perform semantic search using cosine similarity with optional threshold and group filtering

        Args:
            query_embedding: 3072-dimensional embedding vector
            tenant_id: Tenant UUID for filtering results
            top_k: Number of results to return (default: 5, max: 20)
            threshold: Optional minimum similarity score (0.0-1.0) for filtering results
            group_ids: Optional list of group UUIDs to filter chunks by document groups

        Returns:
            List of SearchResult dictionaries with similarity scores above threshold

        Raises:
            ValueError: If tenant_id is invalid or top_k is out of range
            Exception: If database query fails
        """
        # Validate inputs
        if not tenant_id or not tenant_id.strip():
            raise ValueError("tenant_id cannot be empty")

        if not query_embedding or len(query_embedding) != 3072:
            raise ValueError("query_embedding must be a 3072-dimensional vector")

        if top_k <= 0 or top_k > 20:
            raise ValueError("top_k must be between 1 and 20")

        if threshold is not None and not 0.0 <= threshold <= 1.0:
            raise ValueError("threshold must be between 0.0 and 1.0")

        logger.info(
            f"Performing semantic search for tenant_id: {tenant_id}, "
            f"top_k: {top_k}, threshold: {threshold}, group_ids: {group_ids}, "
            f"embedding dimensions: {len(query_embedding)}"
        )

        try:
            # Build semantic search query using pgvector
            # <=> operator returns cosine distance (0 = identical, 2 = opposite)
            # Convert to similarity: 1 - distance (range 0-1, higher = more similar)
            stmt = (
                select(
                    DocumentChunk,
                    Document.filename.label('document_name'),
                    (1 - DocumentChunk.embedding.cosine_distance(query_embedding)).label('similarity_score')
                )
                .join(Document, DocumentChunk.document_id == Document.id)
                .where(DocumentChunk.tenant_id == tenant_id)
            )

            # Apply group filtering if group_ids provided
            if group_ids and len(group_ids) > 0:
                logger.info(
                    f"Applying group filter for {len(group_ids)} groups: {group_ids}",
                    extra={"tenant_id": tenant_id, "group_ids": group_ids}
                )
                # Join with DocumentGroupMembership to filter by groups
                stmt = stmt.join(
                    DocumentGroupMembership,
                    DocumentGroupMembership.document_id == Document.id
                ).where(DocumentGroupMembership.group_id.in_(group_ids))

            stmt = stmt.order_by(
                DocumentChunk.embedding.cosine_distance(query_embedding).asc()
            ).limit(top_k)

            logger.info(f"Executing semantic search query for tenant: {tenant_id}")

            # Execute query
            result = await self.db_session.execute(stmt)
            rows = result.all()

            # Log similarity scores for debugging
            if len(rows) > 0:
                scores = [float(row.similarity_score) for row in rows]
                logger.info(
                    f"Similarity scores for tenant {tenant_id}: "
                    f"min={min(scores):.4f}, max={max(scores):.4f}, "
                    f"avg={sum(scores)/len(scores):.4f}, "
                    f"threshold={threshold}"
                )

            # Convert to list of SearchResult dictionaries with threshold filtering
            search_results = []
            filtered_count = 0

            for row in rows:
                chunk = row.DocumentChunk
                document_name = row.document_name
                similarity_score = float(row.similarity_score)

                # Apply threshold filtering if provided
                if threshold is not None and similarity_score < threshold:
                    filtered_count += 1
                    continue

                search_results.append({
                    'chunk': chunk,
                    'document_name': document_name,
                    'similarity_score': similarity_score
                })

            # Log filtering results
            if threshold is not None and filtered_count > 0:
                logger.info(
                    f"Threshold filtering removed {filtered_count} results below {threshold} "
                    f"for tenant: {tenant_id}, {len(search_results)} results remaining"
                )

            logger.info(
                f"Semantic search completed: found {len(search_results)} results "
                f"for tenant: {tenant_id}"
            )

            return search_results

        except Exception as e:
            logger.error(
                f"Semantic search failed for tenant {tenant_id}: {str(e)}"
            )
            raise

    async def semantic_search_adaptive(
        self,
        query_embedding: List[float],
        tenant_id: str,
        top_k: int = 5,
        min_results: int = 3,
        max_threshold: float = 0.7,
        min_threshold: float = 0.2,
        group_ids: Optional[List[str]] = None
    ) -> List[SearchResult]:
        """
        Búsqueda semántica con threshold adaptativo
        
        Primero intenta con max_threshold. Si no obtiene min_results,
        reduce threshold progresivamente hasta min_threshold.
        
        Args:
            query_embedding: Vector de embedding 3072-dim
            tenant_id: UUID del tenant
            top_k: Máximo de resultados a retornar
            min_results: Mínimo de resultados deseados
            max_threshold: Threshold inicial (más estricto)
            min_threshold: Threshold mínimo (más permisivo)
            group_ids: Filtro opcional por grupos
            
        Returns:
            Lista de SearchResult con threshold óptimo aplicado
        """
        thresholds_to_try = [0.7, 0.6, 0.5, 0.4, 0.3, 0.2]
        thresholds_to_try = [t for t in thresholds_to_try if min_threshold <= t <= max_threshold]
        
        for threshold in thresholds_to_try:
            results = await self.semantic_search(
                query_embedding=query_embedding,
                tenant_id=tenant_id,
                top_k=top_k,
                threshold=threshold,
                group_ids=group_ids
            )
            
            if len(results) >= min_results:
                logger.info(
                    f"Adaptive threshold found optimal value: {threshold} "
                    f"(returned {len(results)} results)"
                )
                return results
        
        # Si no se alcanza min_results, devolver lo mejor que tengamos
        logger.warning(
            f"Adaptive threshold could not find {min_results} results, "
            f"returning results with minimum threshold {min_threshold}"
        )
        
        return await self.semantic_search(
            query_embedding=query_embedding,
            tenant_id=tenant_id,
            top_k=top_k,
            threshold=min_threshold,
            group_ids=group_ids
        )

    async def check_pgvector_extension(self) -> bool:
        """
        Check if pgvector extension is enabled in the database

        Returns:
            True if pgvector extension is available, False otherwise

        Raises:
            Exception: If database connection fails
        """
        try:
            # Check if pgvector extension exists
            stmt = text("SELECT 1 FROM pg_extension WHERE extname = 'vector'")
            result = await self.db_session.execute(stmt)
            extension_exists = result.scalar() is not None

            if extension_exists:
                logger.info("pgvector extension is available")
            else:
                logger.warning("pgvector extension is not available")

            return extension_exists

        except Exception as e:
            logger.error(f"Failed to check pgvector extension: {str(e)}")
            raise

    async def get_tenant_document_count(self, tenant_id: str) -> int:
        """
        Get count of documents for a tenant

        Args:
            tenant_id: Tenant UUID

        Returns:
            Number of documents for the tenant

        Raises:
            ValueError: If tenant_id is invalid
            Exception: If database query fails
        """
        if not tenant_id or not tenant_id.strip():
            raise ValueError("tenant_id cannot be empty")

        try:
            stmt = select(func.count(Document.id)).where(Document.tenant_id == tenant_id)
            result = await self.db_session.execute(stmt)
            count = result.scalar()

            logger.info(f"Tenant {tenant_id} has {count} documents")
            return count

        except Exception as e:
            logger.error(f"Failed to get document count for tenant {tenant_id}: {str(e)}")
            raise

    async def get_tenant_chunk_count(self, tenant_id: str) -> int:
        """
        Get count of document chunks for a tenant

        Args:
            tenant_id: Tenant UUID

        Returns:
            Number of chunks for the tenant

        Raises:
            ValueError: If tenant_id is invalid
            Exception: If database query fails
        """
        if not tenant_id or not tenant_id.strip():
            raise ValueError("tenant_id cannot be empty")

        try:
            stmt = select(func.count(DocumentChunk.id)).where(DocumentChunk.tenant_id == tenant_id)
            result = await self.db_session.execute(stmt)
            count = result.scalar()

            logger.info(f"Tenant {tenant_id} has {count} document chunks")
            return count

        except Exception as e:
            logger.error(f"Failed to get chunk count for tenant {tenant_id}: {str(e)}")
            raise