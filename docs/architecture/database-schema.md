# Database Schema

PostgreSQL 15+ schema definition with pgvector extension for RAG functionality.

## Schema SQL (Prisma Migration Target)

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Tenants table (root of multi-tenant hierarchy)
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    subscription_status VARCHAR(20) NOT NULL DEFAULT 'trial',
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    stripe_customer_id VARCHAR(255) UNIQUE,
    language_preference VARCHAR(2) NOT NULL DEFAULT 'es',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);

-- Tenant limits table
CREATE TABLE tenant_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_type VARCHAR(20) NOT NULL DEFAULT 'trial',
    max_documents INTEGER NOT NULL DEFAULT 15,
    max_messages_per_month INTEGER NOT NULL DEFAULT 50,
    trial_duration_days INTEGER NOT NULL DEFAULT 7,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(10) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    processing_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    error_message TEXT,
    metadata JSONB DEFAULT '{}',
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_documents_tenant_id ON documents(tenant_id);

-- Document chunks table (with vector embeddings)
CREATE TABLE document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    embedding vector(3072),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chunks_tenant_document ON document_chunks(tenant_id, document_id);

-- Vector similarity search index (CRITICAL for RAG performance)
CREATE INDEX idx_chunks_embedding ON document_chunks
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Chat sessions table
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sessions_tenant_user ON chat_sessions(tenant_id, user_id);

-- Chat messages table
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    citations JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_messages_session_created ON chat_messages(session_id, created_at);

-- Document groups table (Epic 7: Navigation & Document Management)
CREATE TABLE document_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    color VARCHAR(7),
    icon VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_document_groups_tenant_id ON document_groups(tenant_id);

-- Document group membership table (Epic 7: Many-to-many relationship)
CREATE TABLE document_group_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES document_groups(id) ON DELETE CASCADE,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(document_id, group_id)
);

CREATE INDEX idx_group_memberships_document ON document_group_memberships(document_id);
CREATE INDEX idx_group_memberships_group ON document_group_memberships(group_id);
```

---

## Prisma Schema Definition

Complete Prisma schema with driver adapters and pgvector support:

```prisma
// prisma/schema.prisma

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Multi-tenant root
model Tenant {
  id           String   @id @default(uuid())
  companyName  String   @map("company_name") @db.VarChar(255)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  users          User[]
  documents      Document[]
  chatSessions   ChatSession[]
  documentGroups DocumentGroup[]
  tenantLimits   TenantLimits?
  tenantUsage    TenantUsage?

  @@map("tenants")
}

model User {
  id                     String    @id @default(uuid())
  tenantId               String    @map("tenant_id")
  email                  String    @unique @db.VarChar(255)
  passwordHash           String    @map("password_hash") @db.VarChar(255)
  name                   String    @db.VarChar(255)
  subscriptionStatus     String    @default("trial") @map("subscription_status") @db.VarChar(20)
  subscriptionExpiresAt  DateTime? @map("subscription_expires_at") @db.Timestamptz(6)
  stripeCustomerId       String?   @unique @map("stripe_customer_id") @db.VarChar(255)
  languagePreference     String    @default("es") @map("language_preference") @db.VarChar(2)
  createdAt              DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt              DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant       Tenant        @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  chatSessions ChatSession[]

  @@index([tenantId])
  @@index([email])
  @@map("users")
}

model TenantLimits {
  id                  String   @id @default(uuid())
  tenantId            String   @unique @map("tenant_id")
  planType            String   @default("trial") @map("plan_type") @db.VarChar(20)
  maxDocuments        Int      @default(15) @map("max_documents")
  maxMessagesPerMonth Int      @default(50) @map("max_messages_per_month")
  trialDurationDays   Int      @default(7) @map("trial_duration_days")
  createdAt           DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("tenant_limits")
}

model TenantUsage {
  id                      String   @id @default(uuid())
  tenantId                String   @unique @map("tenant_id")
  documentsUploaded       Int      @default(0) @map("documents_uploaded")
  messagesThisMonth       Int      @default(0) @map("messages_this_month")
  lastMessageAt           DateTime? @map("last_message_at") @db.Timestamptz(6)
  lastMonthlyReset        DateTime @default(now()) @map("last_monthly_reset") @db.Timestamptz(6)
  createdAt               DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt               DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("tenant_usage")
}

model Document {
  id               String   @id @default(uuid())
  tenantId         String   @map("tenant_id")
  filename         String   @db.VarChar(255)
  fileType         String   @map("file_type") @db.VarChar(10)
  filePath         String   @map("file_path") @db.VarChar(500)
  fileSizeBytes    Int      @map("file_size_bytes")
  processingStatus String   @default("pending") @map("processing_status") @db.VarChar(20)
  errorMessage     String?  @map("error_message") @db.Text
  metadata         Json     @default("{}")
  uploadDate       DateTime @default(now()) @map("upload_date") @db.Timestamptz(6)
  updatedAt        DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant           Tenant                      @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  chunks           DocumentChunk[]
  groupMemberships DocumentGroupMembership[]

  @@index([tenantId])
  @@map("documents")
}

model DocumentChunk {
  id         String   @id @default(uuid())
  documentId String   @map("document_id")
  tenantId   String   @map("tenant_id")
  chunkIndex Int      @map("chunk_index")
  content    String   @db.Text
  // Note: Prisma doesn't natively support pgvector, handle via raw queries or extensions
  // embedding vector(3072)
  metadata   Json     @default("{}")
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  // Relations
  document Document @relation(fields: [documentId], references: [id], onDelete: Cascade)
  tenant   Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, documentId])
  @@map("document_chunks")
}

// Note: For pgvector embeddings, add via migration:
// ALTER TABLE document_chunks ADD COLUMN embedding vector(3072);
// CREATE INDEX idx_chunks_embedding ON document_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

model ChatSession {
  id        String   @id @default(uuid())
  tenantId  String   @map("tenant_id")
  userId    String   @map("user_id")
  title     String   @db.VarChar(255)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant   Tenant        @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  user     User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages ChatMessage[]

  @@index([tenantId, userId])
  @@map("chat_sessions")
}

model ChatMessage {
  id        String   @id @default(uuid())
  sessionId String   @map("session_id")
  role      String   @db.VarChar(20)
  content   String   @db.Text
  citations Json?
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  // Relations
  session ChatSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  @@index([sessionId, createdAt])
  @@map("chat_messages")
}

model DocumentGroup {
  id          String   @id @default(uuid())
  tenantId    String   @map("tenant_id")
  name        String   @db.VarChar(100)
  description String?  @db.Text
  color       String?  @db.VarChar(7)
  icon        String?  @db.VarChar(50)
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant      Tenant                      @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  memberships DocumentGroupMembership[]

  @@index([tenantId])
  @@map("document_groups")
}

model DocumentGroupMembership {
  id         String   @id @default(uuid())
  documentId String   @map("document_id")
  groupId    String   @map("group_id")
  addedAt    DateTime @default(now()) @map("added_at") @db.Timestamptz(6)

  // Relations
  document Document      @relation(fields: [documentId], references: [id], onDelete: Cascade)
  group    DocumentGroup @relation(fields: [groupId], references: [id], onDelete: Cascade)

  @@unique([documentId, groupId])
  @@index([documentId])
  @@index([groupId])
  @@map("document_group_memberships")
}
```

**Important Notes:**
- **pgvector embeddings**: Prisma doesn't natively support the `vector` type. Add the `embedding` column via raw SQL migration after initial schema creation.
- **Driver Adapters**: Enable `previewFeatures = ["driverAdapters"]` for advanced PostgreSQL features and connection pooling.
- **After schema changes**: Always run `npx prisma generate` and `npx prisma migrate dev`.

---

## Key Database Operations

### Vector Similarity Search (Python AI Worker)

```python
from sqlalchemy import select
from pgvector.sqlalchemy import Vector
