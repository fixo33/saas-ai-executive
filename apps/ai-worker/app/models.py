"""
SQLAlchemy models for Python AI Worker
Manages Document and DocumentChunk tables with pgvector embeddings
"""

import uuid
from sqlalchemy import Column, String, Integer, Text, TIMESTAMP, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID, JSONB, BYTEA
from sqlalchemy.orm import declarative_base, relationship
from pgvector.sqlalchemy import Vector

Base = declarative_base()


class Tenant(Base):
    """
    Tenant table (read-only reference for foreign keys)
    This table is managed by Prisma in the NestJS service
    """
    __tablename__ = "tenants"

    id = Column(String, primary_key=True)  # TEXT type as per Prisma
    company_name = Column(String(255), nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"))
    updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"))

    def __repr__(self):
        return f"<Tenant(id={self.id}, company_name={self.company_name})>"


class Document(Base):
    """
    Document metadata table
    Stores uploaded document information with tenant isolation
    """
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))  # TEXT type to match Prisma's UUID string mapping
    tenant_id = Column(
        String,  # TEXT type to match Prisma's UUID mapping
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    filename = Column(String(255), nullable=False)
    file_type = Column(String(10), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    processing_status = Column(String(20), nullable=False, default="pending")
    error_message = Column(Text, nullable=True)
    metadata_ = Column("metadata", JSONB, nullable=False, server_default=text("'{}'::jsonb"))
    upload_date = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"))
    updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"))

    # Relationships
    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Document(id={self.id}, tenant_id={self.tenant_id}, filename={self.filename})>"


class DocumentChunk(Base):
    """
    Document chunk table with vector embeddings for RAG
    Stores text chunks and their 3072-dimensional embeddings (text-embedding-3-large)
    """
    __tablename__ = "document_chunks"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))  # TEXT type to match Prisma's UUID string mapping
    document_id = Column(
        String,  # TEXT type to match Prisma's UUID string mapping
        ForeignKey("documents.id", ondelete="CASCADE"),
        nullable=False
    )
    tenant_id = Column(
        String,  # TEXT type to match Prisma's UUID mapping
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False
    )
    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    embedding = Column(BYTEA)  # Using BYTEA to match Prisma schema
    metadata_ = Column("metadata", JSONB, nullable=False, server_default=text("'{}'::jsonb"))
    created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"))
    updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"), onupdate=text("NOW()"))

    # Relationships
    document = relationship("Document", back_populates="chunks")

    # Composite index for tenant_id and document_id
    __table_args__ = (
        {"comment": "Document chunks with vector embeddings for semantic search"}
    )

    def __repr__(self):
        return f"<DocumentChunk(id={self.id}, document_id={self.document_id}, chunk_index={self.chunk_index})>"


class ChatSession(Base):
    """
    Chat session table for conversation management
    This table is managed by Prisma in the NestJS service
    """
    __tablename__ = "chat_sessions"

    id = Column(String, primary_key=True)  # TEXT type to match Prisma's UUID string mapping
    tenant_id = Column(
        String,  # TEXT type to match Prisma's UUID mapping
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(String, nullable=True)  # Optional user association
    title = Column(String(255), nullable=True)  # Optional session title
    created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"))
    updated_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"), onupdate=text("NOW()"))

    def __repr__(self):
        return f"<ChatSession(id={self.id}, tenant_id={self.tenant_id})>"


class ChatMessage(Base):
    """
    Chat message table for storing conversation history with citations
    Stores user queries and AI responses with citation references
    """
    __tablename__ = "chat_messages"

    id = Column(String, primary_key=True)  # TEXT type to match Prisma's UUID string mapping
    session_id = Column(
        String,  # TEXT type to match Prisma's UUID string mapping
        ForeignKey("chat_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    role = Column(String(20), nullable=False)  # 'user', 'assistant', 'system'
    content = Column(Text, nullable=False)  # Message text
    citations = Column(JSONB, nullable=True)  # JSON array of citation objects (for assistant messages)
    created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("NOW()"))

    # Relationships
    session = relationship("ChatSession", backref="messages")

    # Table constraints
    __table_args__ = (
        {"comment": "Chat messages with citation support for RAG conversations"}
    )

    def __repr__(self):
        return f"<ChatMessage(id={self.id}, session_id={self.session_id}, role={self.role})>"
