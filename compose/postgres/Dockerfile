# PostgreSQL 15 with pgvector extension
FROM postgres:15-alpine

# Install build dependencies
RUN apk add --no-cache \
    build-base \
    git \
    pkgconfig \
    python3-dev

# Install pgvector
RUN git clone --branch v0.5.1 https://github.com/pgvector/pgvector.git && \
    cd pgvector && \
    make && \
    make install && \
    cd .. && \
    rm -rf pgvector

# Clean up build dependencies
RUN apk del build-base git pkgconfig python3-dev

# Copy initialization script
COPY init.sql /docker-entrypoint-initdb.d/

# Set default database
ENV POSTGRES_DB=saas_ai_executive