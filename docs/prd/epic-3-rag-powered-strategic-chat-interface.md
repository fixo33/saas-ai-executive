# Epic 3: RAG-Powered Strategic Chat Interface

**Goal:** Deliver the core strategic chat experience using AI SDK Elements for optimized UI patterns. Users can create and manage multiple chat sessions (similar to ChatGPT conversations), ask business questions in a conversational interface, and the system retrieves relevant document chunks via semantic search. GPT-5 generates structured responses (Options + Recommendation + Action Plan) with verifiable citations. Responses stream in real-time, and chat history is persisted with tenant isolation across multiple conversations.

## Story 3.1: Build Chat Interface UI with AI SDK Elements

As a user,
I want to access a chat interface to ask strategic business questions,
so that I can get AI-powered recommendations based on my documents.

### Acceptance Criteria

1. Next.js `/chat` page implements chat UI using AI SDK's `useChat` hook from `ai/react`
2. Chat interface uses shadcn/ui components for layout (Card, ScrollArea for messages, Input for text entry)
3. AI SDK Elements `Message` component is used for rendering chat messages with proper formatting
4. Message list displays user messages and AI responses in conversation format (user right-aligned, AI left-aligned)
5. Text input field at bottom with Send button (disabled when no text entered)
6. Chat container auto-scrolls to latest message when new message arrives
7. Loading indicator displays while waiting for AI response
8. Empty state shows: "Ask a strategic question about your business" when no messages exist
9. UI is responsive and matches professional shadcn/ui design aesthetic

## Story 3.2: Implement Chat Message Persistence with Tenant Isolation

As the backend system,
I want to persist chat messages in the database with tenant isolation,
so that conversation history is saved and secure.

### Acceptance Criteria

1. Database schema includes ChatSession (id, tenant_id, user_id, title, created_at, updated_at) and ChatMessage (id, session_id, role, content, created_at, citations jsonb)
2. POST `/api/chat/sessions` endpoint creates new chat session for authenticated user with tenant_id and auto-generated title "New Conversation"
3. POST `/api/chat/messages` endpoint accepts session_id, role ('user' or 'assistant'), content, optional citations array
4. Message creation validates session belongs to authenticated user's tenant (tenant_id match)
5. GET `/api/chat/sessions/:id/messages` returns all messages for session, filtered by tenant_id for security
6. Messages are ordered by created_at ascending (chronological conversation order)
7. Citations are stored as JSONB array: [{document_id, document_name, chunk_content, relevance_score}]
8. API returns 403 Forbidden if user attempts to access another tenant's chat session
9. Integration test: create session → add user message → add assistant message → retrieve messages successfully

## Story 3.3: Build Multiple Chat Sessions Management (ChatGPT-style)

As a user,
I want to create, view, and manage multiple chat conversations,
so that I can organize different strategic discussions separately (similar to ChatGPT).

### Acceptance Criteria

1. Chat UI includes sidebar with list of all user's chat sessions (similar to ChatGPT left panel)
2. GET `/api/chat/sessions` endpoint returns all sessions for authenticated user's tenant, ordered by updated_at desc (most recent first)
3. Each session in list displays: title (auto-generated or custom), last message preview (truncated to 50 chars), updated timestamp
4. "New Chat" button creates new session via POST `/api/chat/sessions` and navigates to it
5. Clicking session in list loads that conversation (GET `/api/chat/sessions/:id/messages`)
6. Active session is visually highlighted in sidebar
7. Each session has "Delete" icon/button that calls DELETE `/api/chat/sessions/:id` (with confirmation modal)
8. Each session has "Rename" option that calls PATCH `/api/chat/sessions/:id` with new title
9. Auto-generated title updates to first user message (first 50 chars) when first message is sent
10. Empty state when no sessions: "Start a new conversation" with prominent New Chat button
11. Session list is responsive: collapses to hamburger menu on mobile, full sidebar on desktop
12. Manual test: create 3 sessions, rename one, delete one, switch between them → all data persists correctly

## Story 3.4: Implement Semantic Search for Document Retrieval

As the Python AI worker,
I want to perform semantic search on document embeddings,
so that relevant chunks are retrieved for user queries.

### Acceptance Criteria

1. Python service endpoint POST `/ai/retrieve` accepts query_text, tenant_id, top_k (default 5)
2. Service generates query embedding using OpenAI text-embedding-3-large model
3. pgvector cosine similarity search finds top_k most similar chunks filtered by tenant_id
4. SQL query uses `<=>` operator for cosine distance with ORDER BY distance ASC LIMIT top_k
5. Response returns array of chunks: [{chunk_id, document_id, document_name, content, similarity_score}]
6. Retrieval precision is tested: for known query, relevant chunks appear in top 5 results >70% of test cases
7. Empty results return empty array (not error) if no documents exist for tenant
8. Integration test: upload document with known content → query for that content → verify chunk is retrieved in top results

## Story 3.5: Build Prompt Template for Structured Strategic Responses

As the Python AI worker,
I want to use a prompt template that generates structured strategic responses,
so that AI outputs follow consistent format with options, recommendation, and action plan.

### Acceptance Criteria

1. Prompt template instructs LLM to respond in structured format with three sections: "Options", "Recommendation", "Action Plan"
2. Template includes retrieved document context (top 5 chunks) as part of system message
3. Template emphasizes grounding responses in provided document context with citations
4. Template specifies response language matches user's selected language (Spanish or English)
5. Template includes example output format to guide LLM structure
6. Prompt is stored in Python codebase as reusable template with variable placeholders: {context}, {query}, {language}
7. Unit test: template renders correctly with sample context, query, and language inputs
8. Manual validation: test prompt with GPT-5 generates responses in expected three-section structure

## Story 3.6: Implement LLM Response Generation with Citations

As the Python AI worker,
I want to generate strategic AI responses using GPT-5 with citations to source documents,
so that recommendations are grounded and verifiable.

### Acceptance Criteria

1. Python service endpoint POST `/ai/generate` accepts query_text, tenant_id, language, session_id
2. Service retrieves top 5 relevant chunks using semantic search (calls internal retrieve function)
3. Service constructs prompt using template with retrieved context and user query
4. Service calls OpenAI Chat Completions API with model `gpt-5`, temperature 0.7
5. LLM response is parsed to extract structured sections: Options, Recommendation, Action Plan
6. Citations array is constructed from retrieved chunks: [{document_id, document_name, chunk_content}]
7. Response returns: {response_text, citations, session_id}
8. Response and citations are saved to database via ChatMessage record
9. Integration test: send query → retrieve chunks → generate response → verify response structure and citations present

## Story 3.7: Implement Streaming Responses with AI SDK

As a user,
I want to see AI responses stream in real-time as they're generated,
so that I get immediate feedback and engagement during chat.

### Acceptance Criteria

1. NestJS endpoint POST `/api/chat/stream` uses AI SDK's `streamText` function for streaming LLM responses
2. Endpoint calls Python service to retrieve relevant chunks and construct prompt
3. Endpoint streams OpenAI GPT-5 response chunks to client using Server-Sent Events (SSE) or AI SDK's streaming protocol
4. Frontend `useChat` hook automatically handles streaming chunks and updates UI incrementally
5. AI SDK's `Message` component renders streaming text with proper markdown formatting
6. Citations are included in final streamed message metadata
7. Streaming completes with full message saved to database (content + citations)
8. Error during streaming displays error message in chat UI and stops stream
9. Manual test: send chat message → see response appear word-by-word in real-time → verify complete message saved with citations

## Story 3.8: Display Citations with Clickable Document References

As a user,
I want to see citations displayed with each AI response and click them to view source documents,
so that I can verify the reasoning behind recommendations.

### Acceptance Criteria

1. AI SDK Elements or custom citation component displays citations below each assistant message
2. Each citation shows: document name, snippet of referenced chunk content (truncated to 100 chars)
3. Citations are clickable and open document viewer modal/panel showing full chunk context
4. Citation component uses shadcn/ui Card or Badge styling with distinct visual indicator (icon, color)
5. Citations are numbered [1], [2], [3] corresponding to references in response text (if LLM includes numbers)
6. Document viewer modal displays full chunk content with highlighting of relevant section
7. Multiple citations are displayed as a list below the message, not inline (for clarity)
8. Manual test: AI response includes citations → citations display correctly → clicking citation opens document viewer with correct content

## Story 3.9: Integrate Frontend Chat with Backend Streaming API

As the system,
I want the frontend chat to communicate with backend streaming API seamlessly,
so that users have a smooth conversational experience.

### Acceptance Criteria

1. Frontend `useChat` hook is configured with API endpoint `/api/chat/stream`
2. User message submission triggers POST request with message text, session_id, language preference
3. JWT token is included in request headers for authentication
4. Backend validates tenant_id and session_id match before processing
5. Streaming response is received and displayed incrementally in chat UI
6. After response completes, both user message and assistant response are persisted in database
7. Chat history is loaded from GET `/api/chat/sessions/:id/messages` on page load
8. Error handling displays user-friendly message if API fails or streaming is interrupted
9. Integration test: full flow from user input → API call → streaming response → message persistence → UI update
10. Manual test: user sends message, sees streaming response, refreshes page, sees conversation history intact

## Story 3.10: Implement Error Handling and Fallback Mechanisms

As the system,
I want to handle errors gracefully when external services fail,
so that users receive clear feedback and the application remains stable.

### Acceptance Criteria

1. OpenAI API errors (rate limits, timeouts, authentication failures) are caught and logged with error details
2. When OpenAI fails, user receives error message: "AI service temporarily unavailable. Please try again in a moment."
3. Python AI worker connection failures trigger retry logic (3 attempts with exponential backoff: 1s, 2s, 4s)
4. If Python worker is unreachable after retries, NestJS returns 503 Service Unavailable with message: "Document processing service unavailable"
5. Streaming interruptions (network errors, connection drops) display: "Connection lost. Please refresh and try again."
6. Document processing failures (corrupted files, unsupported formats) set status='failed' with error message stored in database
7. Failed document uploads show user-friendly error: "File processing failed: {reason}. Please try a different file."
8. All external API calls have timeout configured (OpenAI: 30s, Python worker: 60s for processing, 15s for queries)
9. Error responses include correlation ID for debugging: {error: "...", correlation_id: "uuid"}
10. Frontend displays errors in toast notifications or modals (using shadcn/ui Alert/Toast components)
11. Critical errors are sent to Sentry for monitoring (if configured)
12. Integration test: simulate OpenAI API failure → verify retry logic → verify user sees error message
13. Manual test: disconnect Python worker → attempt chat → verify graceful error message displayed

---
