# Feature Specification: Company Description Context

## 1. Overview

Add the ability for users to define a company description that will be used as context in every chat interaction. This description helps the AI understand the user's business, allowing for more targeted and relevant responses.

**Status**: Pending Implementation
**Priority**: High
**Estimated Effort**: 2-3 days (Backend: 1 day, Frontend: 1 day, Testing & Integration: 1 day)

---

## 2. Business Context

### Problem Statement
Currently, the AI assistant has access to uploaded documents within document groups but lacks organizational context about the user's company. This results in more generic responses that don't account for business type, industry, or specific operational context.

### Solution
Allow users to provide a brief company description (max 500 characters) that will be:
1. Stored in the user's tenant profile
2. Automatically included with each chat message
3. Used in the system prompt to personalize AI responses

### Expected Outcome
- More contextually relevant AI responses
- Better understanding of business-specific terminology and challenges
- Foundation for future feature: sector-specific AI agents

---

## 3. User Stories

### US-001: User can set company description
**As a** user setting up my account
**I want to** define a brief description of my company
**So that** the AI can understand my business context and provide more relevant responses

**Acceptance Criteria:**
- User can access company description form in Settings > Company Profile
- User can enter up to 500 characters
- Character counter displays remaining characters in real-time
- User can save and edit the description at any time
- Description is required during onboarding (or marked as optional)
- Success message appears after saving

### US-002: Company description is used in chat context
**As a** chat user
**I want to** my company description to influence AI responses
**So that** the AI provides advice tailored to my business

**Acceptance Criteria:**
- Company description is sent with each chat message to the backend
- Company description appears in the system prompt
- AI responses reflect the company context
- If no description is set, chat continues to work normally

### US-003: User can view and manage company description
**As a** user
**I want to** easily view and update my company description
**So that** I can keep it current as my business evolves

**Acceptance Criteria:**
- Company description is visible in Settings
- User can edit the description at any time
- Previous versions are not tracked (simple overwrite)
- Changes take effect immediately in new chat messages

---

## 4. Technical Specifications

### 4.1 Database Schema

#### New Table/Field: `company_profiles` (or add to existing `tenants` table)

```sql
-- Option A: New dedicated table
CREATE TABLE company_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  description TEXT NOT NULL DEFAULT '',
  industry VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_tenant_id (tenant_id)
);

-- Option B: Add to existing tenants table (if space allows)
ALTER TABLE tenants ADD COLUMN company_description TEXT DEFAULT '';
ALTER TABLE tenants ADD COLUMN industry VARCHAR(100);
```

**Recommended:** Option A (dedicated table) for maintainability and future extensibility.

---

### 4.2 Backend API Endpoints

#### GET /api/tenant/company-description
**Description**: Retrieve the company description for the authenticated user
**Auth**: JWT Required (Tenant Guard)
**Response**:
```json
{
  "id": "uuid",
  "tenant_id": "uuid",
  "description": "We are a B2B SaaS company specializing in marketing automation...",
  "industry": "SaaS",
  "created_at": "2025-10-30T12:00:00Z",
  "updated_at": "2025-10-30T12:00:00Z"
}
```

**Status Codes**:
- `200 OK` - Description retrieved successfully
- `401 Unauthorized` - No valid JWT token
- `404 Not Found` - User has no company description yet (return empty/null)

---

#### POST /api/tenant/company-description
**Description**: Create or update the company description
**Auth**: JWT Required (Tenant Guard)
**Request Body**:
```json
{
  "description": "Brief company description (max 500 chars)",
  "industry": "SaaS" // Optional
}
```

**Validation**:
- `description`: Required, max 500 characters, min 10 characters
- `industry`: Optional, max 100 characters

**Response**:
```json
{
  "id": "uuid",
  "tenant_id": "uuid",
  "description": "We are a B2B SaaS company...",
  "industry": "SaaS",
  "created_at": "2025-10-30T12:00:00Z",
  "updated_at": "2025-10-30T12:00:00Z"
}
```

**Status Codes**:
- `200 OK` - Successfully created/updated
- `400 Bad Request` - Validation failed (e.g., description too long)
- `401 Unauthorized` - No valid JWT token
- `403 Forbidden` - Subscription validation failed

---

#### PUT /api/tenant/company-description
**Description**: Update the company description (full replacement)
**Auth**: JWT Required (Tenant Guard)
**Request Body**: Same as POST
**Response**: Same as POST

**Status Codes**: Same as POST

---

### 4.3 Chat Integration

#### Modify: POST /api/chat/stream
**Current Payload**:
```json
{
  "session_id": "uuid",
  "content": "user message",
  "group_ids": ["group-1", "group-2"],
  "language": "en"
}
```

**New Payload**:
```json
{
  "session_id": "uuid",
  "content": "user message",
  "group_ids": ["group-1", "group-2"],
  "company_description": "We are a B2B SaaS...", // NEW (OPTIONAL)
  "language": "en"
}
```

**Backend Logic**:
1. Fetch user's company description from database
2. Include in system prompt:
   ```
   You are a strategic AI assistant for a company described as:
   "{company_description}"

   Use this context to provide relevant business advice...
   ```
3. If no description exists, use generic system prompt (no change to current behavior)

---

### 4.4 Error Handling

| Error Scenario | Status Code | Message | Handling |
|---|---|---|---|
| Description exceeds 500 chars | 400 | "Description must be 500 characters or less" | Validation error |
| Description less than 10 chars | 400 | "Description must be at least 10 characters" | Validation error |
| Industry exceeds 100 chars | 400 | "Industry must be 100 characters or less" | Validation error |
| Tenant not found | 401 | "Unauthorized" | Auth guard |
| Database error | 500 | "Failed to save company description" | Generic error |

---

## 5. Frontend Specifications

### 5.1 UI Location
**Path**: `/dashboard/settings` → **Company Profile** tab (new tab or section)

### 5.2 Component Structure
```
Settings / Company Profile
├── Header: "Company Information"
├── Description Field
│   ├── Label: "Company Description"
│   ├── Placeholder: "Describe your company (e.g., B2B SaaS in marketing..."
│   ├── TextArea: 500 char limit
│   ├── Character Counter: "125 / 500"
│   └── Help Text: "This description helps the AI provide more relevant responses tailored to your business."
├── Industry Field (Optional)
│   ├── Label: "Industry"
│   ├── Placeholder: "e.g., SaaS, Retail, Manufacturing..."
│   └── Text Input
├── Action Buttons
│   ├── Save Button (Blue, primary)
│   └── Cancel Button (Gray, secondary)
└── Status Messages
    ├── Success: "Company description saved successfully" (green toast)
    └── Error: "Failed to save company description" (red toast)
```

### 5.3 User Interactions

#### Save Company Description
1. User enters description and/or industry
2. User clicks "Save" button
3. Frontend validates:
   - Description is 10-500 characters
   - Industry is ≤100 characters (if provided)
4. If valid:
   - Show loading state on button
   - Call POST/PUT `/api/tenant/company-description`
   - On success: Show toast "Saved successfully" + update UI
   - On error: Show error toast with message
5. If invalid:
   - Show inline error message
   - Prevent submission

#### Load Company Description
1. On component mount, fetch current description
2. Populate form fields
3. If no description exists, show empty form (not an error)
4. Show loading skeleton while fetching

#### Edit Company Description
1. User can edit fields at any time
2. "Save" button becomes enabled after first keystroke
3. Unsaved changes warning (optional): "You have unsaved changes"

---

### 5.4 Design Requirements
- **Design System**: Follow existing design tokens (Tailwind + existing components)
- **Icons**: Use Lucide icons (e.g., `Briefcase`, `Building2` for company context)
- **Animations**: Smooth transitions on success/error states
- **Responsive**: Mobile-friendly (stack vertically on mobile)
- **Accessibility**:
  - Proper labels with `htmlFor` attributes
  - ARIA labels for character counter
  - Focus states on inputs
  - Error states clearly marked

---

## 6. Implementation Tasks

### Backend (NestJS API)

- [ ] Create migration: Add `company_profiles` table
- [ ] Create DTO: `CreateCompanyDescriptionDto`
- [ ] Create DTO: `UpdateCompanyDescriptionDto`
- [ ] Create Controller: `CompanyDescriptionController`
  - `GET /tenant/company-description`
  - `POST /tenant/company-description`
  - `PUT /tenant/company-description`
- [ ] Create Service: `CompanyDescriptionService`
  - `getCompanyDescription(tenantId)`
  - `createCompanyDescription(tenantId, data)`
  - `updateCompanyDescription(tenantId, data)`
- [ ] Add JWT Guard to all endpoints
- [ ] Add Tenant Guard to ensure tenant isolation
- [ ] Integrate with Chat Service
  - Fetch company description in `chatService.stream()`
  - Include in system prompt generation
- [ ] Add validation rules (length, required fields)
- [ ] Add error handling and logging
- [ ] Write unit tests (min 80% coverage)

### Frontend (Next.js Web App)

- [ ] Create API hook: `useCompanyDescription()`
  - `getCompanyDescription()`
  - `updateCompanyDescription(data)`
  - Loading, error, success states
- [ ] Create component: `CompanyDescriptionForm`
  - TextArea with character counter
  - Industry input (optional)
  - Save/Cancel buttons
  - Toast notifications
- [ ] Create page/section: Settings > Company Profile
- [ ] Integrate with existing Settings layout
- [ ] Add form validation (client-side)
- [ ] Add loading states and skeletons
- [ ] Add error boundaries
- [ ] Write component tests (React Testing Library)
- [ ] E2E tests: Save/update/load company description

### Chat Integration

- [ ] Modify `MessageInput` or `ChatInterface` to include `company_description` in request
- [ ] Fetch `company_description` from API on chat page load
- [ ] Store in Zustand store (`chatStore`)
- [ ] Pass to `handleSendMessage()` function
- [ ] Update backend chat endpoint to accept `company_description` parameter
- [ ] Update system prompt template to include company context
- [ ] Test: Verify company context appears in responses

---

## 7. Testing Strategy

### Unit Tests
- **Backend**: Service layer (CRUD operations, validation)
- **Frontend**: Form validation, character counter, button states

### Integration Tests
- **Backend**: API endpoints with auth, database operations
- **Frontend**: API hook integration with component

### E2E Tests (Playwright)
- User sets company description
- User updates company description
- Company description appears in chat responses
- Error handling (invalid input, network errors)

### Manual Testing
- Test on mobile/tablet devices
- Test with different description lengths
- Test with special characters
- Verify chat responses use company context

---

## 8. Security Considerations

- **Authentication**: All endpoints require JWT token (existing guard)
- **Authorization**: Tenant isolation - users can only access their own company description
- **Input Validation**: Max length enforcement (server-side, always)
- **XSS Prevention**: Sanitize description before storing and rendering
- **Rate Limiting**: Consider rate limiting on description updates
- **Audit Trail**: Log who changed company description and when (optional for MVP)

---

## 9. Performance Considerations

- **Caching**: Cache company description in frontend store to avoid repeated API calls
- **Database Index**: Add index on `company_profiles.tenant_id` for fast lookups
- **Query Optimization**: Fetch description once per chat session, not per message
- **Frontend**: Character counter uses debounce (minimal performance impact)

---

## 10. Future Enhancements (Post-MVP)

1. **Auto-generated Suggestions**: System suggests description updates based on documents/conversations
2. **Company Profile Fields**: Add more fields (logo, website, employees, revenue, etc.)
3. **Audit Trail**: Track who modified the description and when
4. **AI Refinement**: Improve company description via edit suggestions
5. **Sector-Specific Agents**: Use company description to route to specialized agents
6. **Company Presets**: Pre-filled descriptions for common industries

---

## 11. Acceptance Criteria (DoD)

- [ ] Backend API endpoints fully implemented and tested
- [ ] Frontend form component fully functional
- [ ] Settings page includes Company Profile section
- [ ] Company description is sent with chat messages
- [ ] Chat responses reflect company context
- [ ] Error handling works for all validation scenarios
- [ ] Unit test coverage > 80%
- [ ] E2E tests pass for happy path and error scenarios
- [ ] Mobile responsive design verified
- [ ] Code reviewed and approved
- [ ] Documentation updated
- [ ] No console errors or warnings
- [ ] Accessible (WCAG 2.1 AA compliance)
- [ ] Performance impact < 50ms on chat response time

---

## 12. Timeline

| Phase | Task | Duration |
|-------|------|----------|
| **Day 1** | Backend: API endpoints + DB migration | 1 day |
| **Day 1-2** | Frontend: Form component + Settings page | 1.5 days |
| **Day 2-3** | Chat integration + testing | 1 day |
| **Day 3** | E2E testing + bug fixes | 0.5 days |
| **Total** | | 2-3 days |

---

## 13. Dependencies

- Existing JWT authentication guard
- Existing Tenant isolation guard
- Existing Chat Service architecture
- Zustand store (for frontend state)
- TanStack React Query (for API calls)
- Tailwind CSS (styling)

---

## 14. Open Questions / Notes

- [ ] Should company description be required or optional in onboarding?
- [ ] Should we add an "industry" field? (Current spec includes it as optional)
- [ ] Should we track version history of descriptions?
- [ ] Should users be able to have multiple company descriptions?
- [ ] Should this feature be behind a subscription tier?

---

## Appendix A: Example System Prompt

**Before** (current):
```
You are a strategic AI assistant for executives and business leaders.
Help them make informed decisions using provided documents as context.
```

**After** (with company description):
```
You are a strategic AI assistant for a company described as:
"We are a B2B SaaS company specializing in marketing automation for mid-market enterprises."

Use this context to provide relevant business advice tailored to their industry,
size, and business model. Help them make informed decisions using provided documents as context.
```

---

## Appendix B: API Response Examples

### GET /api/tenant/company-description (Success)
```json
{
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "tenant_id": "123e4567-e89b-12d3-a456-426614174000",
  "description": "We are a B2B SaaS company specializing in marketing automation for mid-market enterprises. Our platform helps teams streamline their campaigns and improve ROI.",
  "industry": "SaaS",
  "created_at": "2025-10-30T10:00:00Z",
  "updated_at": "2025-10-30T10:00:00Z"
}
```

### GET /api/tenant/company-description (Not Found)
```json
{
  "description": null,
  "industry": null,
  "created_at": null,
  "updated_at": null
}
```

### POST /api/tenant/company-description (Error)
```json
{
  "statusCode": 400,
  "message": "Description must be between 10 and 500 characters",
  "error": "Bad Request"
}
```
