"""
Database configuration for Python AI Worker
Manages async SQLAlchemy engine and session factory
"""

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import text
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Database URL from environment
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL environment variable is not set")

# Convert to async URL for PostgreSQL
# Replace postgresql:// with postgresql+asyncpg://
ASYNC_DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)

# Create async SQLAlchemy engine with connection pooling
# Pool size: 5 connections, max overflow: 10 additional connections
# Note: Do NOT specify poolclass with async engine - it uses NullPool by default
async_engine = create_async_engine(
    ASYNC_DATABASE_URL,
    pool_size=5,
    max_overflow=10,
    pool_pre_ping=True,  # Verify connections before using
    echo=False,  # Set to True for SQL query logging during development
)

# Async session factory
AsyncSessionLocal = async_sessionmaker(
    async_engine,
    class_=AsyncSession,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False
)


async def get_async_db():
    """
    Dependency function for FastAPI to inject async database session
    Usage: db: AsyncSession = Depends(get_async_db)
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def check_database_connection():
    """
    Health check function to verify database connectivity
    Returns True if connection successful, raises exception otherwise
    """
    try:
        async with async_engine.begin() as connection:
            await connection.execute(text("SELECT 1"))
        return True
    except Exception as e:
        raise ConnectionError(f"Failed to connect to database: {str(e)}")


# Legacy sync support for backwards compatibility
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Sync engine for legacy operations
# Note: QueuePool is the default for sync engines, no need to specify
engine = create_engine(
    DATABASE_URL,
    pool_size=5,
    max_overflow=10,
    pool_pre_ping=True,
    echo=False,
)

# Sync session factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


def get_db():
    """
    Legacy sync dependency function for backwards compatibility
    Usage: db: Session = Depends(get_db)
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
