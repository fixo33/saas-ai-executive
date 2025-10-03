# Next Steps

## UX Expert Prompt

Review this PRD and create detailed UI/UX specifications for the AI Executive Assistant platform. Focus on:
- Detailed wireframes for document upload, chat interface, and citation display patterns
- AI SDK Elements integration patterns for optimal chat streaming experience
- Accessibility compliance (WCAG AA) implementation guidance
- Spanish/English bilingual design considerations
- Professional shadcn/ui component usage and theming

Use this PRD as the requirements foundation and refer to the original project brief (`docs/brief.md`) for additional context.

## Architect Prompt

Review this PRD and create the technical architecture document for the AI Executive Assistant platform. Focus on:
- Detailed system architecture for hybrid microservices (NestJS + Python AI worker)
- Database schema design with tenant isolation strategy (PostgreSQL + pgvector)
- RAG pipeline architecture (LangChain integration, embedding strategy, retrieval optimization)
- API contract specifications between NestJS and Python services
- Security architecture for multi-tenant data isolation
- Deployment architecture (Docker Compose for MVP, Kubernetes path for scale)

Use this PRD as the requirements source and refer to the project brief (`docs/brief.md`) for technology stack preferences and Context7 documentation IDs.

---
