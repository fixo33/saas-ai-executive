"""
Add embedding column to document_chunks table

Revision ID: 001_add_embedding_column
Revises:
Create Date: 2025-10-08 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '001_add_embedding_column'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add embedding column and index to document_chunks table"""

    # Enable pgvector extension if not already enabled
    op.execute('CREATE EXTENSION IF NOT EXISTS vector;')

    # Add embedding column with pgvector type (3072 dimensions for text-embedding-3-large)
    op.add_column('document_chunks', sa.Column('embedding', sa.String, nullable=True))

    # Convert the string column to vector type (sa.String is used for compatibility)
    op.execute('ALTER TABLE document_chunks ALTER COLUMN embedding TYPE vector(3072) USING embedding::vector(3072);')

    # Create vector similarity search index for efficient RAG retrieval
    # IVFFlat index with 100 lists for good balance between build time and query speed
    op.execute("""
        CREATE INDEX idx_chunks_embedding
        ON document_chunks
        USING ivfflat (embedding vector_cosine_ops)
        WITH (lists = 100);
    """)


def downgrade() -> None:
    """Remove embedding column and index from document_chunks table"""

    # Drop the index first
    op.execute('DROP INDEX IF EXISTS idx_chunks_embedding;')

    # Drop the embedding column
    op.drop_column('document_chunks', 'embedding')