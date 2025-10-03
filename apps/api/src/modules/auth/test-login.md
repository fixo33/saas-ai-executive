# Manual Test Script: User Login (Story 1.4)

## Prerequisites
- API server running on http://localhost:3001
- PostgreSQL database running with migrations applied
- At least one registered user exists (or create one via registration endpoint)

## Test 1: Successful Login
**Objective:** Verify user can login with valid credentials

### Step 1: Register a test user (if not already exists)
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testlogin@example.com",
    "password": "TestPass123!",
    "name": "Test Login User",
    "company_name": "Test Company",
    "language_preference": "es"
  }'
```

### Step 2: Login with valid credentials
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testlogin@example.com",
    "password": "TestPass123!"
  }'
```

**Expected Result:**
- Status: 200 OK
- Response body contains:
  - `user` object with: id, email, name, tenantId, subscriptionStatus, subscriptionExpiresAt, languagePreference
  - `access_token` (JWT string)
  - **password_hash** is NOT present in user object

### Step 3: Verify JWT token payload
Copy the `access_token` from Step 2 and decode it at https://jwt.io

**Expected Payload:**
```json
{
  "sub": "<user_id>",
  "tenant_id": "<tenant_id>",
  "email": "testlogin@example.com",
  "iat": <issued_at_timestamp>,
  "exp": <expiration_timestamp>
}
```

**Verify:**
- Token expiration is ~7 days from now (604800 seconds = 7 days)
- Payload matches registration token structure

---

## Test 2: Invalid Email (User Not Found)
**Objective:** Verify 401 error for non-existent email

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "nonexistent@example.com",
    "password": "AnyPassword123!"
  }'
```

**Expected Result:**
- Status: 401 Unauthorized
- Error message: "Invalid credentials" (generic message, doesn't reveal email doesn't exist)

---

## Test 3: Invalid Password
**Objective:** Verify 401 error for incorrect password

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testlogin@example.com",
    "password": "WrongPassword999!"
  }'
```

**Expected Result:**
- Status: 401 Unauthorized
- Error message: "Invalid credentials" (generic message, doesn't reveal password is wrong)

---

## Test 4: Invalid Email Format
**Objective:** Verify 400 error for malformed email

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "invalid-email-format",
    "password": "TestPass123!"
  }'
```

**Expected Result:**
- Status: 400 Bad Request
- Validation error indicating email format is invalid

---

## Test 5: Missing Required Fields
**Objective:** Verify 400 error for missing fields

### Test 5a: Missing password
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testlogin@example.com"
  }'
```

**Expected Result:**
- Status: 400 Bad Request
- Validation error indicating "password should not be empty"

### Test 5b: Missing email
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "password": "TestPass123!"
  }'
```

**Expected Result:**
- Status: 400 Bad Request
- Validation error indicating "email should not be empty"

---

## Test 6: Session Record Verification
**Objective:** Verify Session record created in database

### Step 1: Login successfully
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testlogin@example.com",
    "password": "TestPass123!"
  }'
```

### Step 2: Query database for Session record
Open Prisma Studio (http://localhost:5555) or use psql:

```sql
SELECT id, user_id, token_hash, expires_at, created_at
FROM sessions
WHERE user_id IN (SELECT id FROM users WHERE email = 'testlogin@example.com')
ORDER BY created_at DESC
LIMIT 1;
```

**Expected Result:**
- Session record exists with:
  - `user_id` matches the logged-in user's ID
  - `token_hash` is a bcrypt hash (starts with "$2b$10$")
  - `expires_at` is ~7 days from `created_at`
  - `created_at` is recent (within last minute)

---

## Test 7: Multiple Login Sessions
**Objective:** Verify multiple sessions can be created for same user

### Step 1: Login twice with same credentials
```bash
# First login
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testlogin@example.com",
    "password": "TestPass123!"
  }'

# Second login
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testlogin@example.com",
    "password": "TestPass123!"
  }'
```

**Expected Result:**
- Both logins return 200 OK
- Both tokens are different (unique JWT generated each time)
- Both tokens decode to same user_id/tenant_id
- Two separate Session records created in database

### Step 2: Verify in database
```sql
SELECT COUNT(*) as session_count
FROM sessions
WHERE user_id IN (SELECT id FROM users WHERE email = 'testlogin@example.com');
```

**Expected Result:**
- `session_count` >= 2 (sessions accumulate, not replaced)

---

## Test 8: Cross-Story Integration Test
**Objective:** Verify registration and login work together seamlessly

### Step 1: Register a new user
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "integration@example.com",
    "password": "IntegrationTest123!",
    "name": "Integration Test User",
    "company_name": "Integration Corp"
  }'
```

**Save the response:** Note the `access_token` from registration

### Step 2: Immediately login with same credentials
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "integration@example.com",
    "password": "IntegrationTest123!"
  }'
```

**Save the response:** Note the `access_token` from login

### Step 3: Compare tokens
Decode both tokens at https://jwt.io

**Expected Result:**
- Registration token and login token are different strings
- Both tokens have identical payload structure: `{ sub, tenant_id, email, iat, exp }`
- Both tokens have same `sub` (user_id) and `tenant_id`
- Both tokens expire in 7 days

---

## Test Results Summary

| Test | Status | Notes |
|------|--------|-------|
| 1. Successful Login | ⬜ | |
| 2. Invalid Email | ⬜ | |
| 3. Invalid Password | ⬜ | |
| 4. Invalid Email Format | ⬜ | |
| 5a. Missing Password | ⬜ | |
| 5b. Missing Email | ⬜ | |
| 6. Session Record Created | ⬜ | |
| 7. Multiple Sessions | ⬜ | |
| 8. Registration + Login | ⬜ | |

**Legend:** ✅ Pass | ❌ Fail | ⬜ Not Tested

---

## Manual Test Execution

_To be executed after implementation_
