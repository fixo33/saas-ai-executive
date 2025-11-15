# PostgreSQL 15 with pgvector extension (Debian-based for better compatibility)
FROM pgvector/pgvector:pg15

# pgvector is already installed in this image

# Copy initialization script
COPY init.sql /docker-entrypoint-initdb.d/

# Set default database
ENV POSTGRES_DB=saas_ai_executive