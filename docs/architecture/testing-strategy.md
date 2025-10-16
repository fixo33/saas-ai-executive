# Testing Strategy

## Testing Pyramid

```
        /\
       /  \      E2E Tests (Manual → Playwright)
      /    \     - Critical user flows
     /------\    - Cross-browser compatibility
    /        \
   /          \  Integration Tests
  /            \ - API endpoints (Supertest)
 /              \- Component integration
/----------------\
   Unit Tests
   - Business logic
   - Utilities
   - React components
```

**Test Distribution Goal:**
- **70%** Unit tests
- **20%** Integration tests
- **10%** E2E tests

---

## Test Organization

### Frontend Tests

```
apps/web/
├── __tests__/
│   ├── components/
│   │   ├── ChatInterface.test.tsx
│   │   ├── DocumentUpload.test.tsx
│   │   └── UsageCard.test.tsx
│   ├── lib/
│   │   ├── api-client.test.ts
│   │   └── formatters.test.ts
│   └── integration/
│       └── chat-flow.test.tsx
└── jest.config.js
```

**Jest Configuration:**
```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/app/**', // Exclude App Router files
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};
```

---

### Backend Tests

```
apps/api/
├── src/
│   └── modules/
│       └── documents/
│           ├── documents.service.ts
│           └── documents.service.spec.ts
└── test/
    ├── auth.e2e-spec.ts
    ├── documents.e2e-spec.ts
    └── chat.e2e-spec.ts
```

**NestJS Test Setup:**
```typescript
// documents.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsService } from './documents.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('DocumentsService', () => {
  let service: DocumentsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: PrismaService,
          useValue: {
            document: {
              create: jest.fn(),
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should create a document', async () => {
    const mockDocument = { id: 'uuid', filename: 'test.pdf' };
    jest.spyOn(prisma.document, 'create').mockResolvedValue(mockDocument as any);

    const result = await service.create({ /* ... */ });
    expect(result).toEqual(mockDocument);
  });
});
```

---

### E2E Tests (Phase 2 - Playwright)

```
apps/web/e2e/
├── auth.spec.ts
├── document-upload.spec.ts
└── chat-interaction.spec.ts
```

---

## Test Examples

### Frontend Component Test

```typescript
// components/chat/ChatInterface.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatInterface } from './ChatInterface';

jest.mock('ai/react', () => ({
  useChat: () => ({
    messages: [],
    input: '',
    handleInputChange: jest.fn(),
    handleSubmit: jest.fn(),
    isLoading: false,
  }),
}));

describe('ChatInterface', () => {
  it('renders message input', () => {
    render(<ChatInterface sessionId="test-session" />);
    expect(screen.getByPlaceholderText(/type your message/i)).toBeInTheDocument();
  });

  it('submits message on Enter key', async () => {
    const user = userEvent.setup();
    render(<ChatInterface sessionId="test-session" />);

    const input = screen.getByPlaceholderText(/type your message/i);
    await user.type(input, 'Hello{Enter}');

    await waitFor(() => {
      expect(screen.getByText('Hello')).toBeInTheDocument();
    });
  });
});
```

---

### Backend API Test

```typescript
// test/documents.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('DocumentsController (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Get auth token
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'Test123!' });
    authToken = loginRes.body.access_token;
  });

  it('/documents (POST) - should upload document', () => {
    return request(app.getHttpServer())
      .post('/documents')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('file', './test/fixtures/test.pdf')
      .expect(201)
      .expect((res) => {
        expect(res.body.document.filename).toBe('test.pdf');
        expect(res.body.document.processing_status).toBe('pending');
      });
  });

  afterAll(async () => {
    await app.close();
  });
});
```

---

## Accessibility Testing

Accessibility is a critical aspect of our testing strategy. We ensure the platform is usable by people with disabilities through automated and manual testing.

### Automated Accessibility Testing

#### jest-axe Integration
We use jest-axe for automated accessibility testing in our unit tests:

```bash
npm install --save-dev jest-axe
```

**Setup (jest.setup.js):**
```javascript
import '@testing-library/jest-dom'
import { toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)
```

**Example Test:**
```typescript
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { Button } from '@/components/ui/button'

describe('Button Accessibility', () => {
  it('should have no accessibility violations', async () => {
    const { container } = render(<Button>Click me</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
```

### Manual Testing Tools

1. **Lighthouse** - Overall accessibility scoring (target ≥95)
2. **WAVE** - Web accessibility evaluation tool
3. **axe DevTools** - Comprehensive accessibility testing
4. **WebAIM Contrast Checker** - Color contrast validation
5. **Screen Readers** - NVDA (Windows) and VoiceOver (macOS)

### Manual Testing Checklist

#### Color Contrast
- [ ] Normal text (≥4.5:1 contrast)
- [ ] Large text (≥3:1 contrast)
- [ ] UI components (≥3:1 contrast)
- [ ] Focus indicators (≥3:1 contrast)

#### Keyboard Navigation
- [ ] Logical tab order
- [ ] Visible focus indicators
- [ ] All interactive elements reachable
- [ ] Escape key functionality
- [ ] No keyboard traps

#### Screen Reader Support
- [ ] Page titles announced
- [ ] Heading hierarchy (h1-h6)
- [ ] Navigation landmarks
- [ ] Form labels and errors announced
- [ ] ARIA labels on icon-only elements

#### Motion and Animation
- [ ] Prefers-reduced-motion respected
- [ ] No auto-playing animations >5s
- [ ] Pause/play controls for long animations
- [ ] No flashing content

### Continuous Integration

Accessibility tests run automatically in CI:

```yaml
# .github/workflows/ci.yml
- name: Run tests
  run: npm test
- name: Lighthouse CI
  run: lhci autorun
```

### Accessibility Test Coverage

**Components with Automated Tests:**
- Button (14 test cases)
- Input (19 test cases)
- Card (12 test cases)
- MarketingNavbar (16 test cases)
- Footer (17 test cases)

**Pages Requiring Manual Testing:**
- Landing page
- Login/Register
- Dashboard
- Chat interface
- Documents
- Profile

### Reporting

Accessibility results are documented in:
- `docs/accessibility-report-6.8.md` - Comprehensive audit report
- CI/CD pipeline logs - Automated test results
- Pull request reviews - Accessibility validation

### Reference Standards

- [WCAG 2.1 Level AA](https://www.w3.org/TR/WCAG21/)
- [Section 508](https://www.section508.gov/)
- [EN 301 549](https://www.etsi.org/standards/get-standards)

---

### Python AI Worker Test

```python