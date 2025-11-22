# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Epic 9: Audio Recording & Transcription Feature
  - Voice-to-text recording with real-time waveform visualization
  - OpenAI Whisper API integration with automatic transcription
  - Multi-language support (50+ languages with auto-detection)
  - Intelligent transcription caching with 60-80% performance improvement
  - Audio compression and file optimization
  - Comprehensive error handling with user-friendly messages
  - Automatic retry logic with exponential backoff
  - Enhanced cleanup service with detailed metrics
  - Performance monitoring and health checks
  - Complete E2E test suite for audio workflows
  - Comprehensive documentation (setup, user, developer guides)
  - Security enhancements for audio file processing

- Epic 7: Navigation & Advanced Document Management
  - Chat-first navigation with sidebar
  - Document groups and filtering
  - Selective RAG by document groups
  - Stripe payment integration
  - Premium subscription checkout
  - Subscription management UI with customer portal
  - End-to-end testing framework with Playwright
  - Comprehensive API documentation
  - Performance baseline and monitoring

### Changed
- Dashboard renamed to "Usage & Limits"
- Login now redirects to /chat instead of /dashboard
- Mobile navigation now uses collapsible sidebar
- Updated authentication flows for new navigation pattern
- Enhanced document management with group organization
- Updated strategic response prompt to adaptively handle factual vs strategic queries

### Fixed
- Resolved TypeScript compilation errors in Stripe integration
- Fixed E2E test environment configuration
- Updated API version compatibility for Stripe SDK

## [0.2.1] - 2025-11-22

### Fixed
- Corrección: Al eliminar una conversación activa en el sidebar, ahora se redirige correctamente a la ruta de nueva conversación respetando el locale (por ejemplo, `/es/chat`).
- Se corrigieron todos los enlaces y redirecciones del sidebar para que incluyan el locale actual, evitando quedarse en una conversación eliminada o rutas inconsistentes.
- Mejor manejo de rutas activas y navegación internacionalizada en el sidebar y navegación principal.

## [0.2.0] - 2025-10-18

### Added
- Epic 7: Navigation System (Stories 7.1-7.3)
  - Chat-first sidebar navigation with recent chat sessions
  - Top navbar with user dropdown and language selector
  - Post-login redirect to `/chat` instead of dashboard
  - Smart onboarding with inline document upload suggestions
  - Mobile-responsive collapsible sidebar

- Epic 7: Document Groups (Stories 7.4-7.6)
  - Database schema: `DocumentGroup` and `DocumentGroupMembership` tables
  - API endpoints: Full CRUD for document groups
  - Frontend UI: Group creation, editing, filtering, and document assignment
  - Color coding and icon support for groups

- Epic 7: Selective RAG (Story 7.7)
  - Group selector in chat interface
  - Backend support for filtering RAG retrieval by group IDs
  - Python AI worker updated to accept `group_ids` parameter
  - Citations show which group documents belong to

- Epic 7: Stripe Integration (Stories 7.8-7.11)
  - Stripe SDK configured in NestJS backend
  - Checkout flow for premium subscription
  - Webhook handling for subscription activation
  - Customer portal integration for subscription management
  - Subscription management UI in profile page

- Epic 7: End-to-End Testing and Documentation (Story 7.12)
  - Playwright E2E testing framework setup
  - Comprehensive test coverage for all Epic 7 features
  - Accessibility testing with Axe-core integration
  - Performance testing with Lighthouse CI
  - Developer documentation and API specification
  - User guide with feature tutorials
  - Performance baseline documentation

### Changed
- Navigation architecture redesigned to be chat-first
- Authentication flow updated for new routing
- Document management enhanced with group organization
- Payment system integrated with subscription management
- Testing framework expanded to include E2E tests

### Security
- Enhanced JWT validation for new routes
- Stripe webhook signature verification
- Proper tenant isolation for document groups
- Input validation for all new API endpoints

### Performance
- Optimized sidebar rendering with React.memo
- Lazy loading for document groups
- Efficient database queries for group filtering
- Streaming responses for improved chat UX

## [0.1.0] - 2025-09-01

### Added
- Initial MVP release
- User authentication with JWT
- Document upload and processing
- RAG-powered chat interface
- Multi-language support (Spanish/English)
- Subscription management (manual)
- Basic navigation structure
- Document processing pipeline
- AI worker integration
- PostgreSQL database with pgvector
- Basic usage tracking and limits

### Features
- User registration and login
- Document upload (PDF, DOCX, TXT)
- AI-powered chat with document citations
- Trial and premium subscription tiers
- Usage dashboard
- Multi-language interface
- Responsive design

### Technology Stack
- Frontend: Next.js 15+, TypeScript, Tailwind CSS, shadcn/ui
- Backend: NestJS 11.x, TypeScript, Prisma ORM
- Database: PostgreSQL 15+ with pgvector
- AI: Python LangChain, OpenAI GPT integration
- Authentication: JWT with Passport.js
- Infrastructure: Docker ready, CI/CD pipeline

### Known Limitations
- Manual subscription management
- Basic document organization
- Limited navigation features
- No automated testing suite
- Basic performance monitoring

---

## Migration Guide

### From 0.1.0 to 0.2.0

#### Database Changes
Run the following Prisma migrations:
```bash
npx prisma migrate dev
```

#### Environment Variables
Add the following new environment variables:
```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
STRIPE_PREMIUM_PRICE_ID=price_your_price_id
```

#### Frontend Changes
- Update navigation components to use new sidebar structure
- Add group selector to chat interface
- Integrate Stripe checkout components
- Update routing for chat-first navigation

#### Backend Changes
- Configure Stripe service and webhook handlers
- Update chat service to support group filtering
- Add document groups API endpoints
- Implement subscription management logic

---

## Breaking Changes

### Version 0.2.0
- **Route Changes**: Login now redirects to `/chat` instead of `/dashboard`
- **Navigation Structure**: Sidebar-based navigation replaces top navigation
- **API Endpoints**: New document groups endpoints added
- **Database Schema**: New tables for document groups require migration

### Version 0.1.0
No breaking changes - initial release.

---

## Deprecations

### Version 0.2.0
- Manual subscription management will be deprecated in favor of Stripe automation
- Legacy navigation components will be removed in v0.3.0

---

## Security Updates

### Version 0.2.0
- Enhanced webhook signature verification
- Improved input validation for document groups
- Updated CORS configuration for new routes
- Security headers for Stripe integration

### Version 0.1.0
- Initial security implementation with JWT authentication
- Basic input validation and sanitization
- SQL injection prevention with Prisma ORM

---

## Performance Improvements

### Version 0.2.0
- Implemented database indexing for document groups
- Optimized RAG retrieval with group filtering
- Added response caching for frequently accessed data
- Improved bundle size with code splitting

### Version 0.1.0
- Initial performance optimization
- Database query optimization
- Image compression for document processing

---

## Testing

### Version 0.2.0
- Added comprehensive E2E test suite with Playwright
- Accessibility testing with Axe-core
- Performance testing with Lighthouse CI
- Integration tests for Stripe webhooks
- API endpoint testing coverage

### Version 0.1.0
- Basic unit tests implementation
- Manual testing procedures

---

## Documentation

### Version 0.2.0
- Complete API documentation with OpenAPI specification
- Developer guide with setup and architecture
- User guide with feature tutorials
- Performance baseline documentation
- E2E testing documentation

### Version 0.1.0
- Basic README with setup instructions
- Initial API documentation

---

## Support

For questions, bug reports, or feature requests, please:

1. Check the [documentation](./docs/)
2. Search existing [GitHub issues](https://github.com/your-org/saas-ai-executive/issues)
3. Create a new issue with detailed information
4. Contact support at support@yourdomain.com

---

## Roadmap

### Version 0.3.0 (Planned)
- Advanced analytics and reporting
- Real-time collaboration features
- Advanced document annotations
- Enhanced AI capabilities
- Mobile application

### Version 0.4.0 (Planned)
- Enterprise features (SSO, RBAC)
- Advanced search capabilities
- Integration marketplace
- Custom branding options
- Advanced security features

---

*Last Updated: 2025-11-21*