# Epic 4: Multi-language Support & Landing Page

**Goal:** Implement Spanish and English language support across the entire application using Next.js i18n, allowing users to switch languages seamlessly. Create a professional, bilingual landing page that communicates the value proposition, includes demo content, and drives user registration.

## Story 4.1: Configure Next.js Internationalization (i18n) for Spanish and English

As a developer,
I want to set up i18n infrastructure in Next.js,
so that the application supports Spanish and English languages.

### Acceptance Criteria

1. next-intl or next-i18next package is installed and configured in Next.js app
2. Locale configuration defines 'es' (Spanish) and 'en' (English) as supported languages
3. Default locale is set to 'es' (Spanish as primary market)
4. Translation files are organized: `/locales/es.json` and `/locales/en.json`
5. App Router middleware is configured to detect and set locale from URL path or user preference
6. Locale switching updates URL path (e.g., `/es/chat` and `/en/chat`) or uses cookie/localStorage
7. Configuration is documented in README with instructions for adding new translations
8. Test pages confirm i18n is working: text changes when switching between `/es/` and `/en/` routes

## Story 4.2: Translate Core UI Components and Pages

As a user,
I want to see the interface in my preferred language (Spanish or English),
so that I can use the application comfortably.

### Acceptance Criteria

1. All UI text in authentication pages (login, register) is translatable via i18n keys
2. Document upload page (`/documents`) labels, buttons, and messages are translated
3. Chat interface (`/chat`) input placeholders, buttons, and UI text are translated
4. Profile page (`/profile`) labels and form fields are translated
5. Navigation menu items are translated
6. Error messages and validation text are translated for both languages
7. Date formats are localized (Spanish: DD/MM/YYYY, English: MM/DD/YYYY or locale-specific)
8. Translation keys follow consistent naming convention: `page.section.element` (e.g., `chat.input.placeholder`)
9. Manual test: switch language using language selector → all UI text updates correctly

## Story 4.3: Implement Language Selector Component

As a user,
I want to switch between Spanish and English using a language selector,
so that I can use the app in my preferred language.

### Acceptance Criteria

1. Language selector component is built using shadcn/ui Select or DropdownMenu
2. Selector displays current language with flag icon or language code (ES/EN)
3. Selector is placed in application header/navbar for easy access on all pages
4. Clicking selector shows dropdown with Spanish and English options
5. Selecting language updates locale in URL path, cookie, or localStorage
6. Page content updates to new language without full page reload (client-side transition)
7. Language preference persists across sessions (stored in cookie or localStorage)
8. Language selector is accessible via keyboard navigation
9. Manual test: select language → UI updates → refresh page → language preference persists

## Story 4.4: Configure LLM to Respond in User's Selected Language

As a user,
I want the AI to respond in my selected language (Spanish or English),
so that recommendations are in a language I understand.

### Acceptance Criteria

1. Language preference is stored in user session or passed with each chat API request
2. POST `/api/chat/stream` endpoint accepts `language` parameter ('es' or 'en')
3. Python AI worker receives language parameter and includes it in LLM prompt template
4. Prompt template instructs GPT-5 to respond in specified language: "Respond in Spanish" or "Respond in English"
5. LLM responses are validated to be in requested language (manual testing)
6. If language not specified, defaults to Spanish (primary market)
7. Citations remain in original document language (not translated), but AI commentary is in user's language
8. Integration test: send query with language='es' → response is in Spanish; send with language='en' → response is in English

## Story 4.5: Build Professional Landing Page with Value Proposition

As a potential user,
I want to visit a landing page that clearly explains the product value,
so that I understand what the platform offers and can decide to sign up.

### Acceptance Criteria

1. Landing page route `/` (or `/es` and `/en`) displays professional hero section with headline and subheadline
2. Hero section includes clear value proposition: "AI Executive Assistant for SMEs - Strategic recommendations grounded in your business documents"
3. Call-to-action (CTA) button prominently displayed: "Start Free Trial" or "Get Started" linking to `/register`
4. Page uses shadcn/ui components for consistent, polished design (Button, Card, Typography)
5. Hero section includes visual element: demo screenshot, product illustration, or placeholder for demo video
6. Page is responsive: looks professional on desktop, tablet, and mobile
7. Landing page uses Tailwind CSS with professional color scheme (blues/grays suggesting trust and intelligence)
8. Manual test: landing page loads quickly, CTA button links to registration, design matches shadcn/ui quality

## Story 4.6: Add Features Section and Social Proof to Landing Page

As a potential user,
I want to see key features and benefits explained on the landing page,
so that I understand how the platform will help my business.

### Acceptance Criteria

1. Features section displays 3-4 key product benefits with icons and descriptions
2. Features include: "Document Intelligence" (upload and analyze docs), "Strategic Recommendations" (structured AI responses), "Verifiable Citations" (grounded in your data), "Multi-language" (Spanish/English)
3. Each feature uses shadcn/ui Card component with icon, title, and 2-3 sentence description
4. Social proof section includes placeholder testimonials or "Trusted by Spanish SMEs" messaging (real testimonials post-pilot)
5. Features section is responsive with grid layout (2 columns desktop, 1 column mobile)
6. Content is translated for both Spanish and English landing pages
7. Visual hierarchy guides user eye flow: Hero → Features → Social Proof → CTA
8. Manual test: features are clearly presented, content is persuasive and easy to scan

## Story 4.7: Add Demo Video or Screenshots to Landing Page

As a potential user,
I want to see a demo video or screenshots of the platform,
so that I can visualize how it works before signing up.

### Acceptance Criteria

1. Demo section includes embedded video player (YouTube/Vimeo embed) or carousel of product screenshots
2. If screenshots: minimum 3 screens showing document upload, chat interface, and citations display
3. Screenshots use actual product UI (or high-fidelity mocks) to accurately represent features
4. Video (if used) is 60-90 seconds explaining core workflow: upload docs → ask question → get recommendations with citations
5. Demo section is placed between hero and features sections for optimal engagement
6. Video/screenshots are optimized for web (lazy loading, compressed images)
7. Demo section includes caption: "See how [Product Name] helps SMEs make strategic decisions"
8. Manual test: demo content loads correctly, video plays (if used), screenshots are clear and representative

## Story 4.8: Implement Bilingual Landing Page Content

As a potential user,
I want the landing page content to be available in Spanish and English,
so that I can read it in my preferred language.

### Acceptance Criteria

1. Landing page content (hero, features, CTA) is fully translated using i18n
2. `/es` route displays Spanish landing page, `/en` route displays English landing page
3. Default route `/` redirects to `/es` (Spanish default for target market)
4. Language selector in header allows switching between Spanish and English landing pages
5. Meta tags (title, description) are translated for SEO in both languages
6. Translation quality is reviewed: Spanish is natural and culturally appropriate for Spanish SME audience
7. All CTAs, buttons, and links are translated consistently
8. Manual test: visit `/es` → content is in Spanish; visit `/en` → content is in English; language selector works correctly

## Story 4.9: Build Contact/Support Form for Upgrade Requests

As a user,
I want to contact the team to request premium activation or get support,
so that I can upgrade my account or get help when needed.

### Acceptance Criteria

1. `/contact` page displays contact form with fields: name (pre-filled if authenticated), email (pre-filled), subject dropdown, message textarea
2. Subject dropdown options include: "Upgrade to Premium", "Technical Support", "General Inquiry", "Trial Extension Request"
3. Form uses shadcn/ui components (Input, Select, Textarea, Button) with proper validation
4. POST `/api/contact` endpoint receives form data and sends email to support address (configured via `SUPPORT_EMAIL` env var)
5. Email sent using SendGrid or AWS SES with template including: user details, subject, message, tenant_id if authenticated
6. Email subject line: "[Asistente IA] {subject} - {user_email}"
7. Form submission shows success message: "Message sent! We'll respond within 24 hours." (translated in both languages)
8. Failed email sends show error: "Failed to send message. Please email us directly at: support@example.com"
9. Contact form is accessible from: trial expiry modal, limit reached modals, landing page footer, main navigation
10. Unauthenticated users can also use contact form (all fields required)
11. Rate limiting: max 3 contact form submissions per email per hour (prevent spam)
12. Manual test: submit contact form → verify email received → verify success message displayed

---
