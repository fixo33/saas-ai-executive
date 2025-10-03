# Epic 5: Subscription Management & Access Control

**Goal:** Implement a manual subscription management system where administrators can activate or deactivate user accounts via API endpoints. Enforce subscription-based access control: users with inactive subscriptions cannot access the chat interface. Implement usage limits tracking and enforcement for documents (Trial: 15 max, Premium: 100 max) and messages (Trial: 50 total, Premium: 1000/month with auto-reset). Display usage dashboards with proactive warnings at 80% limits. This MVP approach avoids payment gateway integration complexity while enabling controlled pilot user onboarding, cost control, and revenue validation.

## Story 5.1: Add Subscription Status Field to User Model

As a developer,
I want to add subscription_status to the User model,
so that we can track and enforce subscription state per user.

### Acceptance Criteria

1. Prisma schema User model includes `subscription_status` enum field with values: 'active', 'inactive', 'trial'
2. Database migration adds `subscription_status` column with default value 'inactive'
3. User registration sets `subscription_status` to 'trial' by default (7-day trial period assumption)
4. User model includes `subscription_expires_at` timestamp field for trial/subscription expiration tracking
5. GET `/api/user/profile` endpoint returns subscription_status and subscription_expires_at in response
6. Database query confirms new users have subscription_status='trial' after registration
7. Migration is reversible (down migration removes column cleanly)
8. Manual test: register new user → verify subscription_status='trial' in database and API response

## Story 5.2: Create Admin API Endpoints for Subscription Management

As an administrator,
I want API endpoints to manually activate or deactivate user subscriptions,
so that I can control access for pilot users and paying customers.

### Acceptance Criteria

1. POST `/api/admin/users/:userId/activate` endpoint sets subscription_status='active' and subscription_expires_at=null (unlimited)
2. POST `/api/admin/users/:userId/deactivate` endpoint sets subscription_status='inactive'
3. POST `/api/admin/users/:userId/set-trial` endpoint sets subscription_status='trial' and subscription_expires_at to 7 days from now
4. Admin endpoints are protected by admin authorization middleware (checks user role or admin API key)
5. Endpoints return updated user object with new subscription_status
6. Endpoints return 404 if userId not found, 403 if requester is not admin
7. Admin actions are logged (user_id, action, timestamp, admin_id) for audit trail
8. Integration test: call activate endpoint → user subscription_status updates to 'active' in database
9. Manual test: use curl or Postman to activate/deactivate test user accounts successfully

## Story 5.3: Implement Subscription-Based Access Control for Chat

As the system,
I want to block chat access for users with inactive subscriptions,
so that only active/trial users can use the strategic chat feature.

### Acceptance Criteria

1. POST `/api/chat/sessions` endpoint checks user's subscription_status before creating session
2. Endpoint returns 403 Forbidden with message "Subscription required" if status is 'inactive'
3. Endpoint allows access if status is 'active' or 'trial'
4. For 'trial' users, endpoint checks if subscription_expires_at is in the past → returns 403 if expired
5. POST `/api/chat/stream` endpoint performs same subscription check before processing messages
6. Subscription check is implemented as reusable middleware or guard (DRY principle)
7. Frontend chat page displays subscription error message if API returns 403 subscription error
8. Integration test: inactive user attempts to create chat session → receives 403 error
9. Manual test: deactivate user → attempt to use chat → access denied; activate user → chat works

## Story 5.4: Display Subscription Status and Upgrade Prompt in UI

As a user,
I want to see my subscription status in the app,
so that I understand my access level and when I need to upgrade.

### Acceptance Criteria

1. User profile page (`/profile`) displays subscription status badge: 'Active', 'Trial', or 'Inactive'
2. Badge uses shadcn/ui Badge component with color coding: green (active), blue (trial), red (inactive)
3. For trial users, display countdown: "Trial expires in X days" calculated from subscription_expires_at
4. If subscription is inactive, profile shows message: "Your subscription is inactive. Contact us to activate."
5. Chat page (`/chat`) displays banner if user is on trial: "You're on a trial. X days remaining."
6. If user attempts to access chat with inactive subscription, redirect to profile with error message
7. Subscription status updates are fetched from `/api/user/profile` on page load
8. Manual test: trial user sees trial countdown; inactive user sees inactive message and cannot access chat; active user has full access

## Story 5.5: Implement Trial Expiration Check and Auto-Deactivation

As the system,
I want to automatically check trial expiration and deactivate expired trials,
so that access control is enforced without manual intervention.

### Acceptance Criteria

1. Scheduled job or middleware checks if trial users have passed subscription_expires_at timestamp
2. Expired trial users have subscription_status automatically updated to 'inactive'
3. Check runs on each authenticated request (middleware) or via scheduled cron job (every hour)
4. Expired users receive 403 error on next chat request with message "Trial expired"
5. Trial expiration is logged: user_id, expiration_date, timestamp of deactivation
6. GET `/api/user/profile` reflects updated subscription_status='inactive' for expired trials
7. Manual override: admin can extend trial by calling set-trial endpoint with new expiration date
8. Integration test: create user with trial_expires_at in past → next API request sets status to 'inactive'
9. Manual test: create trial user with 1-minute expiration → wait 1 minute → verify auto-deactivation and chat access denied

## Story 5.6: Create Admin Documentation for Manual Subscription Management

As an administrator,
I want documentation on how to manage user subscriptions manually,
so that I can onboard pilot users and manage accounts during MVP phase.

### Acceptance Criteria

1. Documentation file (README or `/docs/admin-guide.md`) explains manual subscription management process
2. Document includes API endpoint descriptions: activate, deactivate, set-trial with example curl commands
3. Document explains how to obtain admin API key or authenticate as admin user
4. Document provides workflow for pilot user onboarding: register → admin activates → user has full access
5. Document includes troubleshooting: how to check subscription status, extend trials, handle errors
6. Example curl commands are tested and work correctly (copy-paste ready)
7. Document notes security: admin endpoints must be protected, API keys should not be committed to Git
8. Manual test: follow documentation to activate a test user → verify process works as documented

## Story 5.7: Create Usage Tracking Tables and Schema

As a developer,
I want to create database tables to track document and message usage per tenant,
so that we can enforce usage limits based on subscription plans.

### Acceptance Criteria

1. Prisma schema includes `TenantLimits` model with fields: tenant_id, max_documents, max_messages_per_month, plan_type
2. Prisma schema includes `TenantUsage` model with fields: tenant_id, documents_count, messages_this_month, messages_total, usage_reset_date
3. Database migration creates both tables with proper foreign key constraints to Tenant table
4. Default limits are set on user registration: Trial gets max_documents=15, max_messages_per_month=50 (stored as messages_total for trial)
5. Premium activation sets max_documents=100, max_messages_per_month=1000
6. TenantUsage initializes with all counters at 0 on tenant creation
7. usage_reset_date is set to first day of next month for premium users
8. Manual test: new trial user registration creates TenantLimits and TenantUsage records with correct defaults

## Story 5.8: Implement Usage Counters with Automatic Increment

As the system,
I want to automatically increment usage counters when documents are uploaded or messages are sent,
so that current usage is always accurately tracked.

### Acceptance Criteria

1. Document upload success triggers increment of TenantUsage.documents_count by 1
2. Chat message send (user role) triggers increment of TenantUsage.messages_this_month by 1 (premium) or messages_total by 1 (trial)
3. Counter increments are atomic (database transaction) to prevent race conditions
4. Failed uploads or messages do not increment counters
5. GET `/api/usage` endpoint returns current usage: {documents_count, messages_this_month, messages_total, limits: {max_documents, max_messages_per_month}}
6. Integration test: upload document → verify documents_count incremented; send message → verify message counter incremented
7. Manual test: perform uploads and messages → check database counters update correctly

## Story 5.9: Enforce Document Upload Limits

As the system,
I want to block document uploads when the tenant reaches their document limit,
so that users stay within their plan restrictions.

### Acceptance Criteria

1. Before processing upload, POST `/api/documents/upload` checks if TenantUsage.documents_count >= TenantLimits.max_documents
2. If limit reached, endpoint returns 403 Forbidden with message: "Document limit reached. You have {count}/{max} documents. Upgrade to continue."
3. Check happens before file is stored on filesystem (prevent wasted storage)
4. Error response includes upgrade CTA: {error: "...", upgrade_url: "/contact" or "/upgrade"}
5. Frontend displays user-friendly error modal with upgrade prompt when 403 received
6. Trial users see: "Trial limit: 15 documents. Contact us for Premium (100 documents)"
7. Premium users see: "Premium limit: 100 documents. Contact us for Enterprise (unlimited)"
8. Integration test: upload documents until limit → next upload returns 403
9. Manual test: reach document limit → verify upload blocked with clear message

## Story 5.10: Enforce Chat Message Limits

As the system,
I want to block chat messages when the tenant reaches their message limit,
so that users stay within their plan restrictions.

### Acceptance Criteria

1. Before processing message, POST `/api/chat/stream` checks usage against limits
2. Trial users: check if messages_total >= 50, return 403 if exceeded
3. Premium users: check if messages_this_month >= 1000, return 403 if exceeded
4. Error response 403 includes: "Message limit reached. Trial: {count}/50 messages used. Contact us for Premium (1,000/month)."
5. Premium error: "Monthly limit reached: {count}/1,000 messages. Resets on {reset_date}."
6. Frontend displays modal with upgrade CTA or reset date information
7. User can still view chat history but cannot send new messages when limit reached
8. Integration test: send messages until limit → next message returns 403
9. Manual test: reach message limit → verify sending blocked, clear error displayed

## Story 5.11: Implement Monthly Usage Reset for Premium Users

As the system,
I want to automatically reset monthly message counters for premium users each month,
so that their usage limits renew without manual intervention.

### Acceptance Criteria

1. Cron job runs every day at 00:00 UTC checking if current date is 1st of month
2. Job resets messages_this_month = 0 for all tenants with subscription_status = 'active' (premium)
3. Job updates usage_reset_date to first day of next month
4. Trial users are NOT affected by monthly reset (messages_total never resets)
5. Reset is logged: tenant_id, previous_count, reset_timestamp
6. Manual reset endpoint POST `/api/admin/tenants/:tenantId/reset-usage` for admin override
7. Integration test: set date to end of month → run cron → verify premium counters reset, trial unchanged
8. Manual test: trigger cron job manually → verify premium message counters reset to 0

## Story 5.12: Build Usage Dashboard UI with Proactive Warnings

As a user,
I want to see my current usage and limits in a dashboard,
so that I can monitor my consumption and know when to upgrade.

### Acceptance Criteria

1. `/profile` or `/usage` page displays usage dashboard with visual progress bars
2. Dashboard shows: Documents used (X/Y), Messages used (X/Y for premium, X/50 total for trial)
3. Progress bars use shadcn/ui Progress component with color coding: green (<80%), yellow (80-99%), red (100%)
4. Trial users see expiration countdown and total message count
5. Premium users see monthly reset date: "Resets in X days (Nov 1)"
6. At 80% of any limit, banner warning displays: "⚠️ You've used 80% of your {documents/messages}. {X} remaining."
7. At 100% limit, modal displays with upgrade CTA: "Limit Reached" with contact/upgrade button
8. Dashboard updates in real-time after uploads or messages (refetch usage data)
9. Manual test: upload documents to 80% → see yellow warning; reach 100% → see blocking modal

---
