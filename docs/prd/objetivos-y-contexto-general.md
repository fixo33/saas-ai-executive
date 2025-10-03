# Objetivos y Contexto General

## Objetivos

- Entregar un asistente estratégico de IA funcional basado en RAG que las PYMEs españolas puedan utilizar para obtener recomendaciones empresariales contextualizadas a partir de sus documentos internos.
- Permitir que las PYMEs suban y procesen documentos empresariales (PDF, XLSX, DOCX) para análisis con IA en menos de 30 minutos tras el registro.
- Proporcionar respuestas estratégicas estructuradas con citas verificables a los documentos fuente, generando confianza en las recomendaciones de la IA.
- Validar el encaje producto-mercado con 3-5 PYMEs piloto españolas logrando una satisfacción del 60% o más indicando que las recomendaciones son "útiles" o "muy útiles".
- Establecer una base técnica escalable que permita la futura expansión hacia una arquitectura multi-agente.
- Lanzar el MVP en 5-6 semanas para validar rápidamente las hipótesis de mercado y recopilar feedback de usuarios con un producto completo y robusto.

## Contexto General


Las pymes españolas carecen de servicios de asesoría estratégica asequibles y contextualizados. Aunque existen herramientas de IA genéricas como ChatGPT, estas no pueden consultar documentos internos de la empresa, lo que hace que sus recomendaciones sean demasiado genéricas para la toma de decisiones empresariales reales. Los consultores de gestión tradicionales resultan prohibitivamente caros para la mayoría de las pymes (10-250 empleados).

Este PRD define una plataforma SaaS de Asistente Ejecutivo de IA que cubre esta necesidad utilizando tecnología RAG (Retrieval Augmented Generation). La plataforma ingiere documentos de la empresa, los procesa en embeddings y genera recomendaciones estratégicas fundamentadas en el contexto real de la compañía, incluyendo citas verificables. La arquitectura híbrida de microservicios (motor de IA en Python + API NestJS + frontend Next.js) está diseñada para entregar un MVP rápidamente, manteniendo una vía clara hacia capacidades futuras de orquestación multi-agente.

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2025-10-02 | 1.0 | Initial PRD creation from project brief | John (PM Agent) |

---
