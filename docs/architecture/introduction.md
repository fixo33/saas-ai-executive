# Introduction

This document outlines the complete fullstack architecture for **Asistente Ejecutivo de IA para PYMEs**, including backend systems, frontend implementation, and their integration. It serves as the single source of truth for AI-driven development, ensuring consistency across the entire technology stack.

This unified approach combines what would traditionally be separate backend and frontend architecture documents, streamlining the development process for modern fullstack applications where these concerns are increasingly intertwined.

## Starter Template or Existing Project

**N/A - Greenfield Project**

This is a greenfield project with no existing starter template. The architecture is designed from scratch based on the specific requirements outlined in the PRD, optimized for:
- Rapid MVP development (5-6 weeks timeline)
- RAG-powered AI capabilities with Python/LangChain
- Multi-tenant SaaS architecture
- Future scalability toward multi-agent systems

The tech stack has been carefully selected to balance rapid development velocity (leveraging Next.js, NestJS, shadcn/ui) with the specialized AI/ML requirements (Python, LangChain, OpenAI).

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2025-10-03 | 1.3 | Updated all configurations: next.config.js → next.config.ts with TypeScript, added complete Prisma schema with driver adapters | Winston (Architect) |
| 2025-10-03 | 1.2 | Added comprehensive best practices sections for Next.js 15.1+, NestJS 11.x, Prisma 5.x, and LangChain (verified with Context7 MCP) | Winston (Architect) |
| 2025-10-03 | 1.1 | Updated tech stack versions: Next.js 15.1+, NestJS 11.x (verified with Context7 MCP) | Winston (Architect) |
| 2025-10-02 | 1.0 | Initial architecture document creation from PRD and brief | Winston (Architect) |

---
