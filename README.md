# AI Executive Assistant for SMBs

AI-powered executive assistant platform for small and medium businesses, featuring document analysis, strategic insights, and multi-tenant architecture.

## 🎯 Core Features

### 🎤 Audio Recording & Transcription
- **Voice-to-Text**: Record audio directly in your browser with automatic transcription
- **Multi-Language Support**: 50+ languages with automatic detection
- **Intelligent Caching**: Smart caching reduces duplicate processing by 60-80%
- **High Accuracy**: State-of-the-art Whisper API with confidence scoring
- **Real-time Feedback**: Waveform visualization and confidence indicators

### 📄 Document Intelligence
- **Multi-Format Support**: PDF, DOCX, XLSX, and more
- **AI-Powered Analysis**: Extract insights and generate summaries
- **Vector Search**: Semantic search across document content
- **Version Control**: Track document changes and history

### 💬 Strategic Chat Interface
- **Context-Aware Conversations**: AI understands your business context
- **Citation System**: Sources and references for all AI responses
- **Multi-Session Support**: Separate conversations for different topics
- **Export Capabilities**: Save and share chat transcripts

### 🔒 Enterprise Security
- **Multi-Tenant Architecture**: Complete data isolation between organizations
- **Role-Based Access Control**: Granular permissions and user management
- **End-to-End Encryption**: Secure data transmission and storage
- **Audit Logging**: Comprehensive activity tracking

### 💳 Flexible Pricing
- **Tiered Plans**: Free, Professional, and Enterprise tiers
- **Usage-Based Billing**: Pay only for what you use
- **No Hidden Costs**: Transparent pricing with clear feature limits

## Project Structure

```
saas-ai-executive/
├── apps/
│   ├── web/                          # Next.js 15+ frontend
│   │   ├── src/
│   │   │   ├── app/                  # App Router pages
│   │   │   ├── components/           # React components
│   │   │   ├── lib/                  # Utils, API clients
│   │   │   └── types/                # TypeScript types
│   │   ├── .env.local.example
│   │   ├── next.config.ts            # TypeScript config
│   │   └── package.json
│   ├── api/                          # NestJS backend
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── health/               # Health check module
│   │   │   └── common/               # Guards, interceptors
│   │   ├── .env.example
│   │   └── package.json
│   └── ai-worker/                    # Python AI service
│       ├── app/
│       │   ├── main.py
│       │   ├── routers/
│       │   ├── services/
│       │   ├── models.py
│       │   └── config.py
│       ├── requirements.txt
│       └── .env.example
├── packages/
│   └── shared/                       # Shared TypeScript types
│       ├── src/
│       │   ├── types/
│       │   ├── constants/
│       │   └── utils/
│       └── package.json
├── docker-compose.yml                # PostgreSQL + pgvector
├── package.json                      # Root workspaces config
└── README.md
```

## Prerequisites

- **Node.js**: 20.0.0 or higher
- **npm**: 10.0.0 or higher
- **Python**: 3.11 or higher
- **Docker**: Latest version (for PostgreSQL)
- **Git**: Latest version

## Initial Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd saas-ai-executive
```

### 2. Install Dependencies

```bash
# Install all workspace dependencies
npm install

# Install shared package dependencies
cd packages/shared && npm install && cd ../..
```

### 3. Set Up Environment Variables

⚠️ **SECURITY WARNING:** Never commit `.env` files or API keys to version control!

#### Copy Example Files

```bash
# Root (optional - for shared variables)
cp .env.example .env

# Frontend (Next.js)
cp apps/web/.env.local.example apps/web/.env.local

# Backend (NestJS)
cp apps/api/.env.example apps/api/.env

# AI Worker (Python)
cp apps/ai-worker/.env.example apps/ai-worker/.env
```

#### Generate JWT Secret

```bash
# Generate a cryptographically secure JWT secret (32+ characters)
node scripts/generate-jwt-secret.js

# Copy the output to apps/api/.env as JWT_SECRET
```

#### Configure Required Variables

**Frontend (`apps/web/.env.local`):**
```bash
# IMPORTANT: Client-side Next.js vars MUST use NEXT_PUBLIC_ prefix
NEXT_PUBLIC_API_URL=http://localhost:3001/v1
```

**Backend (`apps/api/.env`):**
```bash
# Database connection string
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas_ai_executive

# JWT Secret (generate with: node scripts/generate-jwt-secret.js)
JWT_SECRET=<paste-generated-secret-here>

# OpenAI API Key (get from: https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-proj-your-api-key-here

# Audio Recording & Transcription (Optional: defaults to OPENAI_API_KEY)
WHISPER_API_KEY=sk-proj-your-api-key-here
WHISPER_MODEL=whisper-1
WHISPER_TIMEOUT=30000
WHISPER_RETRY_ATTEMPTS=3
WHISPER_LANGUAGE_DEFAULT=auto

# Audio File Processing
AUDIO_MAX_FILE_SIZE=26214400  # 25MB in bytes
AUDIO_TEMP_DIR=./temp/audio
AUDIO_CLEANUP_HOURS=24

# Audio Rate Limiting
AUDIO_RATE_LIMIT_REQUESTS=10
AUDIO_RATE_LIMIT_WINDOW=60000  # 1 minute

# AI Worker URL
AI_WORKER_URL=http://localhost:8000

# Server Port
PORT=3001

# Stripe Configuration (see: [Stripe Setup for Local Development](#stripe-setup-for-local-development))
STRIPE_SECRET_KEY=sk_test_your-secret-key-here
STRIPE_PUBLISHABLE_KEY=pk_test_your-publishable-key-here
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret-here
STRIPE_PREMIUM_PRICE_ID=price_your-price-id-here
```

**AI Worker (`apps/ai-worker/.env`):**
```bash
# Database connection string (same as NestJS)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas_ai_executive

# OpenAI API Key (same as NestJS)
OPENAI_API_KEY=sk-proj-your-api-key-here

# Server Port
PORT=8000
```

#### Environment Variables Reference

| Variable | Service | Required | Description |
|----------|---------|----------|-------------|
| `DATABASE_URL` | api, ai-worker | ✅ Yes | PostgreSQL connection string |
| `JWT_SECRET` | api | ✅ Yes | JWT signing secret (32+ chars) |
| `OPENAI_API_KEY` | api, ai-worker | ✅ Yes | OpenAI API key |
| `AI_WORKER_URL` | api | ⚠️ Default: http://localhost:8000 | Python worker URL |
| `NEXT_PUBLIC_API_URL` | web | ✅ Yes | Backend API URL |
| `PORT` | api, ai-worker | ⚠️ Defaults: 3001, 8000 | Server ports |
| `STRIPE_SECRET_KEY` | api | ⚠️ For payments | Stripe secret key (test/live) |
| `STRIPE_PUBLISHABLE_KEY` | api | ⚠️ For payments | Stripe publishable key (test/live) |
| `STRIPE_WEBHOOK_SECRET` | api | ⚠️ For payments | Stripe webhook signing secret |
| `STRIPE_PREMIUM_PRICE_ID` | api | ⚠️ For payments | Premium subscription price ID |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | web | ⚠️ For payments | Client-side Stripe key |

**Note:** Missing required environment variables will cause the application to fail at startup with a clear error message listing the missing variables.

## Stripe Setup for Local Development

This platform uses Stripe for subscription management and payment processing. Follow these steps to set up Stripe for local development.

### 1. Create Stripe Account

1. **Sign up for Stripe**: [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register)
2. **Verify your email** and complete the basic setup
3. **Enable test mode** using the toggle in the left sidebar (blue toggle labeled "Test mode")

### 2. Get Test Mode API Keys

1. **Navigate to Developers → API keys** in the Stripe Dashboard
2. **Copy the test keys** (not live keys):
   - **Publishable key**: Starts with `pk_test_`
   - **Secret key**: Starts with `sk_test_`

3. **Add keys to your environment**:
   ```bash
   # apps/api/.env
   STRIPE_SECRET_KEY=sk_test_your_actual_secret_key_here
   STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key_here
   ```

### 3. Create Premium Product and Price

1. **Navigate to Products → Add product** in Stripe Dashboard
2. **Create a new product** with these settings:
   - **Name**: "Premium Subscription"
   - **Description**: "Premium features with unlimited documents and messages"
   - **Type**: "Service"

3. **Set up pricing**:
   - **Price type**: "Recurring"
   - **Currency**: USD (or your preferred currency)
   - **Amount**: $29.00 per month (or your preferred price)
   - **Billing period**: "Monthly"

4. **Copy the Price ID**:
   - After creating, click on the price to see details
   - The Price ID looks like: `price_1O8xYZ2eZvKYlo2CXXXXXXXXX`
   - Add it to your environment: `STRIPE_PREMIUM_PRICE_ID=price_xxxxxxxxx`

### 4. Configure Webhooks for Local Development

#### Option A: Using Stripe CLI (Recommended)

1. **Install Stripe CLI**:
   ```bash
   # Download from: https://stripe.com/docs/stripe-cli
   # Or using npm:
   npm install -g stripe-cli
   ```

2. **Login to Stripe**:
   ```bash
   stripe login
   ```

3. **Start webhook forwarding**:
   ```bash
   stripe listen --forward-to localhost:3001/v1/stripe/webhooks
   ```

4. **Copy the webhook signing key**:
   - The CLI will display a webhook signing secret
   - It looks like: `whsec_1234567890abcdef...`
   - Add it to your environment: `STRIPE_WEBHOOK_SECRET=whsec_xxx`

#### Option B: Using ngrok (Alternative)

1. **Install ngrok**: [https://ngrok.com/download](https://ngrok.com/download)

2. **Start ngrok**:
   ```bash
   ngrok http 3001
   ```

3. **Configure webhook in Stripe Dashboard**:
   - Go to Developers → Webhooks
   - Click "Add endpoint"
   - Use your ngrok URL: `https://your-ngrok-url.ngrok.io/v1/stripe/webhooks`
   - Select events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the signing secret to your environment

### 5. Test Payment Flow

#### Test Card Numbers

Use these test card numbers in Stripe Checkout (test mode only):

| Card Number | Uses | Description |
|-------------|------|-------------|
| 4242 4242 4242 4242 | ✅ Success | Successful payment |
| 4000 0000 0000 0002 | ❌ Decline | Generic decline |
| 4000 0000 0000 9995 | ❌ Insufficient Funds | Insufficient funds |
| 4000 0000 0000 3220 | ❡ 3D Secure | Requires 3D Secure verification |
| 5555 5555 5555 4444 | ✅ Success | Mastercard (different card brand) |

For any test card, use:
- **Expiry**: Any future date (e.g., 12/34)
- **CVC**: Any 3 digits (e.g., 123)
- **Name**: Any name (e.g., "Test User")

#### Testing the Complete Flow

1. **Start your local servers**:
   ```bash
   # Terminal 1: Backend
   npm run dev:api

   # Terminal 2: Frontend
   npm run dev:web

   # Terminal 3: Stripe webhooks (if using CLI)
   stripe listen --forward-to localhost:3001/v1/stripe/webhooks
   ```

2. **Test the subscription flow**:
   - Register/login to your application
   - Navigate to Profile → Upgrade to Premium
   - Click "Upgrade to Premium" button
   - Complete checkout with test card `4242 4242 4242 4242`
   - Verify subscription activation in your profile

3. **Test customer portal**:
   - Go to Profile as a premium user
   - Click "Manage Subscription"
   - Test updating payment method or cancelling

### 6. Environment Variables Summary

Update your environment files with these Stripe variables:

**Backend (`apps/api/.env`)**:
```bash
# Stripe Test Mode Configuration
STRIPE_SECRET_KEY=sk_test_your_actual_secret_key_here
STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_from_cli_or_dashboard
STRIPE_PREMIUM_PRICE_ID=price_your_price_id_from_dashboard
```

**Frontend (`apps/web/.env.local`)**:
```bash
# Stripe Test Mode (Client-side)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key_here
```

### 7. Production Deployment Notes

⚠️ **IMPORTANT**: When deploying to production:

1. **Switch to Live Mode**: Toggle off "Test mode" in Stripe Dashboard
2. **Get Live API Keys**: Use live keys that start with `sk_live_` and `pk_live_`
3. **Configure Production Webhooks**: Set up webhooks for your production URL
4. **Create Live Products**: Create products and prices in live mode
5. **Update Environment Variables**: Use live keys in production environment

### 8. Common Issues and Solutions

#### Webhook Issues

**Problem**: Webhook events not being received
**Solution**:
- Ensure Stripe CLI is running and forwarding correctly
- Check that your backend server is accessible
- Verify webhook endpoint URL is correct

#### Test Cards Declined

**Problem**: Test card being declined unexpectedly
**Solution**:
- Make sure you're in test mode in Stripe Dashboard
- Use the correct test card numbers from the table above
- Check that your product and price are properly configured

#### CORS Issues

**Problem**: Stripe Checkout not loading
**Solution**:
- Verify your domain is added to Stripe's allowed domains
- Check that your frontend URL is correctly configured
- Ensure you're using the correct publishable key

#### Subscription Not Activating

**Problem**: Payment successful but subscription not activated
**Solution**:
- Check webhook events are being received in your backend logs
- Verify webhook signature validation is working
- Ensure database updates are processing correctly

### 9. Additional Resources

- **[Stripe Test Mode Documentation](https://stripe.com/docs/testing)**: Complete testing guide
- **[Stripe Checkout Integration](https://stripe.com/docs/payments/checkout)**: Detailed integration guide
- **[Stripe Webhooks Guide](https://stripe.com/docs/webhooks)**: Webhook configuration and testing
- **[Stripe Dashboard](https://dashboard.stripe.com)**: Account management and monitoring

### 10. Security Best Practices

- **Never commit live API keys** to version control
- **Use environment variables** for all sensitive data
- **Test thoroughly** in test mode before using live mode
- **Monitor webhook events** for any unusual activity
- **Keep Stripe CLI updated** to the latest version

## 4. Set Up Python Virtual Environment

```bash
cd apps/ai-worker
python -m venv venv

# Activate virtual environment:
# On Windows (Git Bash):
source venv/Scripts/activate
# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

### 5. Start PostgreSQL Database

```bash
# From project root
docker-compose up -d

# Verify PostgreSQL is running
docker ps

# Verify pgvector extension is installed
docker exec -it saas-ai-executive-postgres psql -U postgres -d saas_ai_executive -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

## Running Services Locally

### Start All Services

Open **three separate terminal windows**:

**Terminal 1 - Frontend (Next.js):**
```bash
npm run dev:web
# Or: cd apps/web && npm run dev
```
Access at: http://localhost:3000

**Terminal 2 - Backend (NestJS):**
```bash
npm run dev:api
# Or: cd apps/api && npm run start:dev
```
Access at: http://localhost:3001

**Terminal 3 - AI Worker (Python):**
```bash
cd apps/ai-worker
source venv/Scripts/activate  # Windows Git Bash
# source venv/bin/activate    # macOS/Linux
uvicorn app.main:app --reload --port 8000
```
Access at: http://localhost:8000

## Health Check Verification

Verify all services are running correctly:

```bash
# Next.js frontend
curl http://localhost:3000/health

# NestJS backend
curl http://localhost:3001/health

# Python AI Worker
curl http://localhost:8000/health
```

Expected responses:
- **Next.js**: `{"status":"ok"}`
- **NestJS**: `{"status":"ok","timestamp":"2025-10-03T..."}`
- **Python**: `{"status":"ok","timestamp":"2025-10-03T..."}`

## Development Scripts

```bash
# Frontend
npm run dev:web          # Start Next.js dev server
npm run build:web        # Build Next.js for production
npm run lint:web         # Lint frontend code

# Backend
npm run dev:api          # Start NestJS dev server
npm run build:api        # Build NestJS for production
npm run lint:api         # Lint backend code

# Database
docker-compose up -d     # Start PostgreSQL
docker-compose down      # Stop PostgreSQL
docker-compose logs -f   # View PostgreSQL logs
```

## Technology Stack

- **Frontend**: Next.js 15.1+, TypeScript 5.3+, Tailwind CSS 3.4+
- **Backend**: NestJS 11.x, TypeScript 5.3+
- **AI Worker**: Python 3.11+, FastAPI, LangChain 0.1.x
- **Database**: PostgreSQL 15+ with pgvector extension
- **Monorepo**: npm workspaces

## Design System

Our project uses **Design System v2.0** with glassmorphism aesthetics and accessibility-first principles.

### 🎨 Key Features
- **Blue/Purple Gradient Theme**: Modern, expressive color palette
- **Glassmorphism Effects**: Semi-transparent cards with backdrop blur
- **OKLCH Color Space**: Perceptually uniform colors
- **WCAG 2.1 AA Compliance**: Full accessibility support
- **Component Library**: Comprehensive shadcn/ui-based components

### 📚 Documentation
- **[Complete Design System Guide](./docs/design-system.md)** - Full documentation
- **[Component Showcase](./apps/web/src/app/\[locale\]/\(marketing\)/design-system)** - Interactive examples
- **[Contributing Guidelines](./docs/CONTRIBUTING.md)** - How to use and contribute to the design system
- **[Component Guidelines](./docs/design-system/component-guidelines.md)** - Detailed component usage

### 🚀 Quick Start
```typescript
// Using design tokens
<div className="bg-background text-primary">
  <h1 className="text-4xl font-bold">Hero Title</h1>
  <p className="text-secondary">Body text</p>
  <Button variant="default">Primary Action</Button>
</div>

// Component examples
<Card variant="glass">
  <CardHeader>
    <CardTitle>Feature Title</CardTitle>
  </CardHeader>
</Card>

<Badge variant="green">Success</Badge>
<Alert variant="destructive">Error message</Alert>
```

### 🎯 Design Tokens
All styling uses design tokens from `docs/design-tokens.json`:
- Colors: OKLCH-based color system
- Typography: Consistent font scale and weights
- Spacing: 4px grid system
- Components: Pre-defined variants and states

### 🔗 Resources
- **[Live Design System](http://localhost:3000/design-system)** - Interactive component showcase (when running locally)
- **[Design Tokens JSON](./docs/design-tokens.json)** - Machine-readable token definitions
- **[Component Documentation](./docs/design-system/component-guidelines.md)** - Usage guidelines and best practices

## Architecture

This project uses a **hybrid microservices architecture**:

- **Frontend**: Next.js (App Router) deployed to Vercel
- **Backend**: NestJS API Gateway handling HTTP requests and authentication
- **AI Worker**: Python FastAPI service for LangChain RAG pipelines
- **Data Layer**: PostgreSQL with pgvector for vector similarity search

## Security Warning

⚠️ **NEVER commit `.env` files or API keys to version control!**

All sensitive configuration is stored in `.env` files which are git-ignored. Always use the `.env.example` files as templates.

## Troubleshooting

### Port Already in Use

If you see "port already in use" errors:

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3000 | xargs kill -9
```

### PostgreSQL Connection Issues

```bash
# Check if PostgreSQL is running
docker ps

# Restart PostgreSQL
docker-compose restart postgres

# View PostgreSQL logs
docker-compose logs -f postgres
```

### Python Dependencies Issues

```bash
# Recreate virtual environment
cd apps/ai-worker
rm -rf venv
python -m venv venv
source venv/Scripts/activate  # Windows
pip install -r requirements.txt
```

## Next Steps

After completing the initial setup, proceed with:

1. Database schema setup with Prisma
2. Authentication implementation
3. Document upload functionality
4. RAG pipeline integration
5. Frontend UI components

## Contributing

See project documentation in `/docs` for development guidelines and architecture details.

## License

Proprietary - All rights reserved
