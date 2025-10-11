# Admin Subscription Management Guide

**Last Updated:** 2025-10-11

## Table of Contents

1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Setting Up Admin API Key](#setting-up-admin-api-key)
4. [API Endpoint Reference](#api-endpoint-reference)
   - [Activate User Subscription](#activate-user-subscription)
   - [Deactivate User Subscription](#deactivate-user-subscription)
   - [Set User Trial Period](#set-user-trial-period)
5. [Workflows](#workflows)
   - [Pilot User Onboarding](#pilot-user-onboarding)
   - [Extend Expired Trial](#extend-expired-trial)
   - [Deactivate User](#deactivate-user)
6. [Troubleshooting](#troubleshooting)
7. [Security Considerations](#security-considerations)
8. [Complete Examples](#complete-examples)

## Introduction

This guide explains how to manually manage user subscriptions during the MVP phase of the SaaS AI Executive Assistant. These tools are essential for:

- Onboarding pilot users and early customers
- Managing subscription status before payment gateway integration
- Providing trial extensions and customer support
- Administrative control over user access

The admin endpoints provide three core operations:
- **Activate**: Grant unlimited premium access
- **Deactivate**: Block access to chat features
- **Set Trial**: Grant or extend 7-day trial periods

## Prerequisites

Before using the admin subscription management tools, ensure you have:

- Node.js 18+ and npm installed
- PostgreSQL database running with pgvector extension
- NestJS API server running: `cd apps/api && npm run start:dev`
- ADMIN_API_KEY configured in `apps/api/.env` (see setup below)
- Basic familiarity with curl commands and JSON responses

## Setting Up Admin API Key

The admin API key authenticates your requests to subscription management endpoints.

### Generate a Secure API Key

Use this command to generate a cryptographically secure 64-character key:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Example output:
```
8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a
```

### Configure the API Key

1. Add the generated key to your `apps/api/.env` file:
   ```bash
   ADMIN_API_KEY=8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a
   ```

2. Restart the NestJS API server to load the new environment variable:
   ```bash
   cd apps/api
   npm run start:dev
   ```

### 🔒 Security Warning

- **NEVER** commit `.env` files to Git (they are already git-ignored)
- Store API keys securely in a password manager or secrets vault
- **DO NOT** share API keys via email, chat, or insecure channels
- Rotate API keys periodically (recommended: every 30-60 days)
- In production, use HTTPS and secure environment variable management

## API Endpoint Reference

All admin endpoints require authentication via the `X-Admin-API-Key` header:

```bash
-H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

### Activate User Subscription

**Endpoint:** `POST /admin/users/{userId}/activate`

**Purpose:** Grant unlimited premium access to paying users

**Request:**
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/activate \
  -H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

**Response (200 OK):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "tenant_id": "550e8400-e29b-41d4-a716-446655440001",
    "subscription_status": "active",
    "subscription_expires_at": null,
    "language_preference": "en",
    "created_at": "2025-10-11T00:00:00Z",
    "updated_at": "2025-10-11T00:00:00Z"
  },
  "message": "User subscription activated successfully"
}
```

**Effect:**
- Sets `subscription_status` to `"active"`
- Sets `subscription_expires_at` to `null` (unlimited access)
- User can access all chat features without restrictions

### Deactivate User Subscription

**Endpoint:** `POST /admin/users/{userId}/deactivate`

**Purpose:** Block access for users (expired trials, payment issues, etc.)

**Request:**
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/deactivate \
  -H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

**Response (200 OK):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "subscription_status": "inactive",
    "subscription_expires_at": null,
    "..."
  },
  "message": "User subscription deactivated successfully"
}
```

**Effect:**
- Sets `subscription_status` to `"inactive"`
- User is immediately blocked from chat access (403 Forbidden)
- SubscriptionGuard enforces this restriction automatically

### Set User Trial Period

**Endpoint:** `POST /admin/users/{userId}/set-trial`

**Purpose:** Grant or extend a 7-day trial period

**Request:**
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/set-trial \
  -H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

**Response (200 OK):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "subscription_status": "trial",
    "subscription_expires_at": "2025-10-18T00:00:00Z",
    "..."
  },
  "message": "User trial period set successfully"
}
```

**Effect:**
- Sets `subscription_status` to `"trial"`
- Sets `subscription_expires_at` to NOW + 7 days
- Can be used to extend expired trials or grant new trials

## Workflows

### Pilot User Onboarding

Standard workflow for onboarding paying customers during MVP phase:

1. **User Registration**
   ```bash
   curl -X POST http://localhost:3001/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "company_name": "Acme Corp",
       "email": "pilot@acme.com",
       "password": "SecurePass123!",
       "name": "Jane Smith",
       "language_preference": "en"
     }'
   ```

2. **User Gets Automatic Trial**
   - New users automatically receive 7-day trial
   - `subscription_status: "trial"`
   - `subscription_expires_at: NOW + 7 days`

3. **Admin Verifies Payment**
   - Payment processed externally (email, bank transfer, etc.)
   - Admin receives payment confirmation

4. **Admin Activates User**
   ```bash
   curl -X POST http://localhost:3001/admin/users/{USER_ID}/activate \
     -H "X-Admin-API-Key: {ADMIN_API_KEY}"
   ```

5. **User Has Premium Access**
   - User can access all chat features
   - No subscription expiration date

### Extend Expired Trial

Workflow for users whose trial has expired:

1. **User Reports Issue**
   - User can't access chat (403 Forbidden)
   - Trial period has expired

2. **Admin Checks Status**
   ```sql
   SELECT id, email, subscription_status, subscription_expires_at
   FROM users
   WHERE email = 'user@example.com';
   ```

3. **Admin Approves Extension**
   - Review user's request and usage
   - Decide to grant extension

4. **Admin Extends Trial**
   ```bash
   curl -X POST http://localhost:3001/admin/users/{USER_ID}/set-trial \
     -H "X-Admin-API-Key: {ADMIN_API_KEY}"
   ```

5. **User Regains Access**
   - New 7-day trial period starts immediately
   - User can access chat again

### Deactivate User

Workflow for removing user access:

1. **Deactivation Reason**
   - Payment failed/refunded
   - Terms of service violation
   - User request

2. **Admin Deactivates**
   ```bash
   curl -X POST http://localhost:3001/admin/users/{USER_ID}/deactivate \
     -H "X-Admin-API-Key: {ADMIN_API_KEY}"
   ```

3. **User Loses Access**
   - Immediately blocked from chat
   - Receives 403 Forbidden on all chat requests

## Troubleshooting

### How to Find User ID

**Option 1: Database Query**
```sql
SELECT id, email, name, subscription_status, subscription_expires_at
FROM users
WHERE email = 'user@example.com';
```

**Option 2: User Profile Endpoint** (requires user JWT)
```bash
curl -X GET http://localhost:3001/api/user/profile \
  -H "Authorization: Bearer {USER_JWT_TOKEN}"
```

### How to Check Subscription Status

**Database Query:**
```sql
SELECT
  id,
  email,
  subscription_status,
  subscription_expires_at,
  CASE
    WHEN subscription_status = 'active' THEN 'Full Access'
    WHEN subscription_status = 'trial' AND subscription_expires_at > NOW() THEN 'Trial Active'
    WHEN subscription_status = 'trial' AND subscription_expires_at <= NOW() THEN 'Trial Expired'
    WHEN subscription_status = 'inactive' THEN 'No Access'
    ELSE 'Unknown'
  END as access_level
FROM users
WHERE email = 'user@example.com';
```

### Common Errors

**403 Forbidden - Invalid/Missing API Key**
```json
{
  "error": {
    "code": "ADMIN_ACCESS_REQUIRED",
    "message": "Administrative access required for this operation",
    "timestamp": "2025-10-11T12:00:00Z"
  }
}
```
**Solution:**
- Verify API key in `apps/api/.env`
- Restart API server after changing environment variables
- Ensure `X-Admin-API-Key` header is included in requests

**404 Not Found - User Does Not Exist**
```json
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User with ID 'invalid-uuid' not found",
    "timestamp": "2025-10-11T12:00:00Z"
  }
}
```
**Solution:**
- Verify user ID format (should be UUID)
- Check database for correct user ID using email lookup
- Ensure user hasn't been deleted

**500 Internal Server Error - Database Issues**
```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred",
    "timestamp": "2025-10-11T12:00:00Z",
    "request_id": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```
**Solution:**
- Check PostgreSQL server is running
- Verify database connection in `apps/api/.env`
- Check API server logs for detailed error information

### Verify API Key is Working

Test with an invalid API key to confirm authentication is working:
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/activate \
  -H "X-Admin-API-Key: invalid-key"
```

Expected response: 403 Forbidden

If you get 403, the authentication system is working correctly.

## Security Considerations

### Protect Admin API Key

- **Storage:** Use password manager or secrets vault (1Password, Bitwarden, AWS Secrets Manager)
- **Sharing:** Never share via email, Slack, or other insecure channels
- **Access:** Limit to authorized administrators only
- **Rotation:** Change every 30-60 days or if compromise suspected

### Production Security

- **HTTPS Only:** Always use HTTPS in production (not HTTP)
- **Environment Variables:** Store API keys in secure environment variable systems
- **Network Security:** Consider limiting admin endpoint access to internal networks or VPN
- **Monitoring:** Monitor audit logs for suspicious admin activity

### Audit Logs

All admin actions are automatically logged with:
- Timestamp
- Admin identifier (API_KEY or admin ID)
- User ID affected
- Action type (ACTIVATE_SUBSCRIPTION, DEACTIVATE_SUBSCRIPTION, SET_TRIAL)

Check logs in the API server console or log files.

## Complete Examples

### Example 1: Activate Paying Customer

**Scenario:** New customer Jane Smith wants premium access after trying the trial.

**Step 1: User Registration**
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "company_name": "Tech Solutions Inc",
    "email": "jane@techsolutions.com",
    "password": "SecurePass123!",
    "name": "Jane Smith",
    "language_preference": "en"
  }'
```

**Response:**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "jane@techsolutions.com",
    "subscription_status": "trial",
    "subscription_expires_at": "2025-10-18T00:00:00Z"
  }
}
```

**Step 2: Admin Activates User**
```bash
curl -X POST http://localhost:3001/admin/users/550e8400-e29b-41d4-a716-446655440000/activate \
  -H "X-Admin-API-Key: 8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a"
```

**Step 3: Verification**
- User logs in and has unlimited chat access
- No subscription expiration date
- Admin action logged in system

### Example 2: Extend Expired Trial

**Scenario:** User John Doe's trial expired and he requests an extension.

**Step 1: Check User Status**
```sql
SELECT id, email, subscription_status, subscription_expires_at
FROM users
WHERE email = 'john@example.com';
```

**Result:**
```
id | email | subscription_status | subscription_expires_at
550e8400-e29b-41d4-a716-446655440001 | john@example.com | inactive | 2025-10-10T00:00:00Z
```

**Step 2: Admin Extends Trial**
```bash
curl -X POST http://localhost:3001/admin/users/550e8400-e29b-41d4-a716-446655440001/set-trial \
  -H "X-Admin-API-Key: 8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a"
```

**Response:**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "email": "john@example.com",
    "subscription_status": "trial",
    "subscription_expires_at": "2025-10-18T00:00:00Z"
  },
  "message": "User trial period set successfully"
}
```

**Step 3: User Regains Access**
- John can now access chat again
- New trial expires in 7 days

### Example 3: Deactivate Non-Paying User

**Scenario:** User Sarah Johnson stops payment and needs to be deactivated.

**Step 1: Find User ID**
```sql
SELECT id, email FROM users WHERE email = 'sarah@company.com';
```

**Step 2: Admin Deactivates User**
```bash
curl -X POST http://localhost:3001/admin/users/550e8400-e29b-41d4-a716-446655440002/deactivate \
  -H "X-Admin-API-Key: 8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a"
```

**Step 3: Verification**
- Sarah receives 403 Forbidden when trying to access chat
- Subscription status changed to "inactive"
- Admin action logged for audit purposes

---

## Support

For issues with the admin subscription management tools:

1. Check the troubleshooting section above
2. Review API server logs for detailed error messages
3. Verify database connection and API key configuration
4. Contact the development team for technical support

**Note:** This guide is for MVP phase manual subscription management. Future versions will include automated payment processing and self-service subscription management.