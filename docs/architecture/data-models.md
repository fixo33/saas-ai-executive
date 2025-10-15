# Data Models

Core business entities that drive the multi-tenant RAG-powered assistant. These models are implemented in Prisma (NestJS/TypeScript) and SQLAlchemy (Python AI Worker), with strict tenant isolation enforced at the ORM level.

## Tenant

**Purpose:** Represents a company/organization in the multi-tenant architecture. Every other entity is scoped to a tenant via `tenant_id` foreign key.

**Key Attributes:**
- `id`: UUID - Primary key
- `company_name`: String - Organization name (displayed in UI)
- `created_at`: Timestamp - Registration date
- `updated_at`: Timestamp - Last modification

**TypeScript Interface:**

```typescript
interface Tenant {
  id: string;
  company_name: string;
  created_at: Date;
  updated_at: Date;
}
```

**Relationships:**
- One-to-Many: Users (a tenant has multiple users)
- One-to-Many: Documents (a tenant owns multiple documents)
- One-to-Many: ChatSessions (a tenant has multiple chat sessions)
- One-to-One: TenantLimits (plan configuration)
- One-to-One: TenantUsage (current usage tracking)

---

## User

**Purpose:** Individual user account with authentication credentials. Users belong to a tenant and inherit tenant-scoped permissions.

**Key Attributes:**
- `id`: UUID - Primary key
- `email`: String (unique) - Login identifier and contact
- `password_hash`: String - bcrypt hashed password (salt rounds: 10)
- `name`: String - Display name
- `tenant_id`: UUID - Foreign key to Tenant (multi-tenant isolation)
- `subscription_status`: Enum - 'trial' | 'active' | 'inactive'
- `subscription_expires_at`: Timestamp (nullable) - Trial expiration date
- `language_preference`: String - 'es' | 'en' (default: 'es')
- `created_at`: Timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
type SubscriptionStatus = 'trial' | 'active' | 'inactive';
type LanguagePreference = 'es' | 'en';

interface User {
  id: string;
  email: string;
  password_hash: string; // Never exposed in API responses
  name: string;
  tenant_id: string;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: Date | null;
  stripe_customer_id: string | null;  // 🆕 Epic 7: Stripe integration
  language_preference: LanguagePreference;
  created_at: Date;
  updated_at: Date;
}

// Sanitized version for API responses
interface UserResponse {
  id: string;
  email: string;
  name: string;
  tenant_id: string;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: Date | null;
  stripe_customer_id: string | null;  // 🆕 Epic 7
  language_preference: LanguagePreference;
  created_at: Date;
}
```

**Relationships:**
- Many-to-One: Tenant (user belongs to one tenant)
- One-to-Many: ChatSessions (user creates multiple chat sessions)

---

## Document

**Purpose:** Metadata for uploaded business documents (PDF, DOCX, XLSX). Actual file stored in filesystem, embeddings stored in DocumentChunk.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (isolation)
- `filename`: String - Original filename with extension
- `file_type`: String - 'pdf' | 'docx' | 'xlsx'
- `file_path`: String - Local storage path (e.g., `/uploads/{tenant_id}/{uuid}-{filename}`)
- `file_size_bytes`: Integer - File size for validation
- `processing_status`: Enum - 'pending' | 'processing' | 'completed' | 'failed'
- `error_message`: String (nullable) - Processing error details if failed
- `metadata`: JSONB - Extensible field for future features (tags, categories, page count)
- `upload_date`: Timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
type DocumentFileType = 'pdf' | 'docx' | 'xlsx';
type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

interface Document {
  id: string;
  tenant_id: string;
  filename: string;
  file_type: DocumentFileType;
  file_path: string;
  file_size_bytes: number;
  processing_status: ProcessingStatus;
  error_message: string | null;
  metadata: Record<string, any>; // JSONB for extensibility
  upload_date: Date;
  updated_at: Date;
}
```

**Relationships:**
- Many-to-One: Tenant (document belongs to one tenant)
- One-to-Many: DocumentChunks (document split into multiple chunks)

---

## DocumentChunk

**Purpose:** Text fragments from processed documents with vector embeddings for semantic search. Core entity for RAG retrieval.

**Key Attributes:**
- `id`: UUID - Primary key
- `document_id`: UUID - Foreign key to Document
- `tenant_id`: UUID - Foreign key to Tenant (denormalized for fast filtering)
- `chunk_index`: Integer - Position in document (0-based)
- `content`: Text - Extracted text content (max ~1000 chars per chunk)
- `embedding`: Vector(3072) - OpenAI text-embedding-3-large vector
- `metadata`: JSONB - Page number, section, character offsets
- `created_at`: Timestamp

**TypeScript Interface:**

```typescript
interface DocumentChunk {
  id: string;
  document_id: string;
  tenant_id: string;
  chunk_index: number;
  content: string;
  embedding: number[]; // 3072-dimensional vector (pgvector type in DB)
  metadata: {
    page?: number;
    section?: string;
    char_start?: number;
    char_end?: number;
  };
  created_at: Date;
}

// For RAG retrieval results
interface RetrievedChunk {
  chunk_id: string;
  document_id: string;
  document_name: string;
  content: string;
  similarity_score: number; // Cosine similarity (0-1)
  metadata: Record<string, any>;
}
```

**Relationships:**
- Many-to-One: Document (chunk belongs to one document)
- Many-to-One: Tenant (chunk scoped to tenant)

**Index Requirements:**
- Vector index on `embedding` column using pgvector (`vector_cosine_ops`)
- Composite index on `(tenant_id, document_id)` for filtered queries

---

## ChatSession

**Purpose:** Individual chat conversation (similar to ChatGPT conversation threads). Users can have multiple parallel sessions.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (isolation)
- `user_id`: UUID - Foreign key to User (session owner)
- `title`: String - Auto-generated from first message or custom
- `created_at`: Timestamp
- `updated_at`: Timestamp - Updates on new message

**TypeScript Interface:**

```typescript
interface ChatSession {
  id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

// With message count for UI
interface ChatSessionWithStats {
  id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  message_count: number;
  last_message_preview: string | null;
  created_at: Date;
  updated_at: Date;
}
```

**Relationships:**
- Many-to-One: Tenant (session belongs to tenant)
- Many-to-One: User (session owned by user)
- One-to-Many: ChatMessages (session contains messages)

---

## ChatMessage

**Purpose:** Individual message in a chat session (user query or AI response with citations).

**Key Attributes:**
- `id`: UUID - Primary key
- `session_id`: UUID - Foreign key to ChatSession
- `role`: Enum - 'user' | 'assistant' | 'system'
- `content`: Text - Message text content
- `citations`: JSONB - Array of document references (for assistant messages)
- `created_at`: Timestamp

**TypeScript Interface:**

```typescript
type MessageRole = 'user' | 'assistant' | 'system';

interface Citation {
  document_id: string;
  document_name: string;
  chunk_content: string;
  relevance_score: number;
}

interface ChatMessage {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  citations: Citation[] | null; // Only for assistant messages
  created_at: Date;
}

// For streaming responses (AI SDK format)
interface StreamingMessage {
  id: string;
  role: MessageRole;
  content: string; // Incrementally updated
  citations?: Citation[];
}
```

**Relationships:**
- Many-to-One: ChatSession (message belongs to session)

---

## TenantLimits

**Purpose:** Plan-based usage limits for each tenant (trial vs premium). Enforced before operations.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (one-to-one)
- `plan_type`: Enum - 'trial' | 'premium' | 'enterprise' (future)
- `max_documents`: Integer - Document upload limit (trial: 15, premium: 100)
- `max_messages_per_month`: Integer - Chat message limit (trial: 50 total, premium: 1000/month)
- `trial_duration_days`: Integer - Trial length (default: 7)
- `created_at`: Timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
type PlanType = 'trial' | 'premium' | 'enterprise';

interface TenantLimits {
  id: string;
  tenant_id: string;
  plan_type: PlanType;
  max_documents: number;
  max_messages_per_month: number;
  trial_duration_days: number;
  created_at: Date;
  updated_at: Date;
}

// Plan presets
const PLAN_LIMITS: Record<PlanType, Omit<TenantLimits, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>> = {
  trial: {
    plan_type: 'trial',
    max_documents: 15,
    max_messages_per_month: 50, // Total, not monthly
    trial_duration_days: 7,
  },
  premium: {
    plan_type: 'premium',
    max_documents: 100,
    max_messages_per_month: 1000,
    trial_duration_days: 0, // No trial for premium
  },
  enterprise: {
    plan_type: 'enterprise',
    max_documents: -1, // Unlimited
    max_messages_per_month: -1,
    trial_duration_days: 0,
  },
};
```

**Relationships:**
- One-to-One: Tenant (limits configured per tenant)

---

## TenantUsage

**Purpose:** Current usage tracking for enforcement and dashboard display. Updated atomically on operations.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (one-to-one)
- `documents_count`: Integer - Current uploaded documents (decrements on delete)
- `messages_this_month`: Integer - Messages sent this month (resets monthly for premium)
- `messages_total`: Integer - All-time message count (for trial absolute limit)
- `usage_reset_date`: Timestamp - Next monthly reset date (1st of next month)
- `last_reset_at`: Timestamp (nullable) - Last monthly reset timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
interface TenantUsage {
  id: string;
  tenant_id: string;
  documents_count: number;
  messages_this_month: number;
  messages_total: number;
  usage_reset_date: Date;
  last_reset_at: Date | null;
  updated_at: Date;
}

// Combined view for UI dashboard
interface UsageDashboard {
  tenant_id: string;
  plan_type: PlanType;
  documents: {
    current: number;
    limit: number;
    percentage: number;
  };
  messages: {
    current: number;
    limit: number;
    percentage: number;
    reset_date: Date | null; // Only for premium
  };
  subscription_status: SubscriptionStatus;
  days_until_trial_expiry: number | null;
}
```

**Relationships:**
- One-to-One: Tenant (usage tracked per tenant)

---

## DocumentGroup

**Purpose:** Logical grouping of documents for selective RAG retrieval (Epic 7). Users can organize documents by category (e.g., "Marketing", "Finance", "Legal").

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (isolation)
- `name`: String - Group name (max 100 chars)
- `description`: String (nullable) - Optional description
- `color`: String (nullable) - Hex color for UI (e.g., "#3B82F6")
- `icon`: String (nullable) - Icon identifier (e.g., "briefcase", "folder")
- `created_at`: Timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
interface DocumentGroup {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  created_at: Date;
  updated_at: Date;
}

// With document count for UI
interface DocumentGroupWithCount {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  document_count: number;
  created_at: Date;
  updated_at: Date;
}
```

**Relationships:**
- Many-to-One: Tenant (group belongs to tenant)
- Many-to-Many: Document (via DocumentGroupMembership)

---

## DocumentGroupMembership

**Purpose:** Junction table for many-to-many relationship between documents and groups. A document can belong to multiple groups.

**Key Attributes:**
- `id`: UUID - Primary key
- `document_id`: UUID - Foreign key to Document
- `group_id`: UUID - Foreign key to DocumentGroup
- `added_at`: Timestamp - When document was assigned to group

**TypeScript Interface:**

```typescript
interface DocumentGroupMembership {
  id: string;
  document_id: string;
  group_id: string;
  added_at: Date;
}

// For RAG filtering queries
interface GroupWithDocumentIds {
  group_id: string;
  group_name: string;
  document_ids: string[];
}
```

**Relationships:**
- Many-to-One: Document (membership links to document)
- Many-to-One: DocumentGroup (membership links to group)

**Index Requirements:**
- Composite unique index on `(document_id, group_id)` to prevent duplicates
- Index on `document_id` for efficient lookup
- Index on `group_id` for efficient group deletion

---

## Entity Relationship Diagram

```mermaid
erDiagram
    Tenant ||--o{ User : "has users"
    Tenant ||--o{ Document : "owns documents"
    Tenant ||--o{ ChatSession : "has sessions"
    Tenant ||--o{ DocumentGroup : "owns groups"
    Tenant ||--|| TenantLimits : "configured with"
    Tenant ||--|| TenantUsage : "tracks usage"

    User ||--o{ ChatSession : "creates sessions"

    Document ||--o{ DocumentChunk : "split into chunks"
    Document ||--o{ DocumentGroupMembership : "belongs to groups"

    DocumentGroup ||--o{ DocumentGroupMembership : "contains documents"

    ChatSession ||--o{ ChatMessage : "contains messages"

    Tenant {
        uuid id PK
        string company_name
        timestamp created_at
        timestamp updated_at
    }

    User {
        uuid id PK
        uuid tenant_id FK
        string email UK
        string password_hash
        string name
        enum subscription_status
        timestamp subscription_expires_at
        string stripe_customer_id UK
        enum language_preference
        timestamp created_at
        timestamp updated_at
    }

    Document {
        uuid id PK
        uuid tenant_id FK
        string filename
        enum file_type
        string file_path
        int file_size_bytes
        enum processing_status
        string error_message
        jsonb metadata
        timestamp upload_date
        timestamp updated_at
    }

    DocumentChunk {
        uuid id PK
        uuid document_id FK
        uuid tenant_id FK
        int chunk_index
        text content
        vector_3072 embedding
        jsonb metadata
        timestamp created_at
    }

    ChatSession {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        string title
        timestamp created_at
        timestamp updated_at
    }

    ChatMessage {
        uuid id PK
        uuid session_id FK
        enum role
        text content
        jsonb citations
        timestamp created_at
    }

    TenantLimits {
        uuid id PK
        uuid tenant_id FK
        enum plan_type
        int max_documents
        int max_messages_per_month
        int trial_duration_days
        timestamp created_at
        timestamp updated_at
    }

    TenantUsage {
        uuid id PK
        uuid tenant_id FK
        int documents_count
        int messages_this_month
        int messages_total
        timestamp usage_reset_date
        timestamp last_reset_at
        timestamp updated_at
    }

    DocumentGroup {
        uuid id PK
        uuid tenant_id FK
        string name
        string description
        string color
        string icon
        timestamp created_at
        timestamp updated_at
    }

    DocumentGroupMembership {
        uuid id PK
        uuid document_id FK
        uuid group_id FK
        timestamp added_at
        UNIQUE document_id_group_id
    }
```

**Key Changes (Epic 7):**
- Added `DocumentGroup` entity for document organization
- Added `DocumentGroupMembership` junction table for many-to-many relationship
- Added `stripe_customer_id` to User for Stripe integration
- Updated Tenant relationships to include DocumentGroup

---
