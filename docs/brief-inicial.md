Se ha completado el análisis de todas las conversaciones. A continuación, se presenta el *brief* completo y detallado para el desarrollo del **MVP de Asistente Ejecutivo de IA para PYMEs** en el plazo de **4 semanas**.

---

## **Brief del Proyecto: Asistente Ejecutivo de IA para PYMEs (MVP)**

| Área | Detalle |
| :--- | :--- |
| **Nombre del Proyecto** | Asistente Ejecutivo de IA para PYMEs (SaaS) |
| **Objetivo del MVP** | Validar la propuesta de valor central: **Razonamiento Estratégico** basado en documentos internos del cliente mediante un chat con RAG. |
| **Plazo Máximo** | **4 Semanas** |
| **Alcance** | RAG funcional + Chat UI + Carga de Documentos + Gestión Manual de Suscripciones. |
| **Audiencia Inicial** | PYMEs españolas. |

---

## 1. Stack Tecnológico Elegido (Aceleración y Escalabilidad)

Se ha optado por una **Arquitectura Híbrida de Microservicios** que utiliza la velocidad de desarrollo de Python para el núcleo de IA y la robustez de NestJS para la capa web, manteniendo la escalabilidad para futuros sistemas de multi-agentes.

| Componente | Tecnología Seleccionada | Justificación Estratégica |
| :--- | :--- | :--- |
| **Frontend** | **Next.js** (Framework) + **shadcn/ui** (Componentes) + **AI Elements** (Utilidades UI/IA) | Máxima velocidad de desarrollo UI con componentes de alta calidad y listos para producción. |
| **Backend (API Gateway)** | **NestJS + TypeScript** | Conocimiento del equipo, estructura modular y eficiencia para manejar la autenticación, la capa de API y la comunicación en tiempo real (Chat). |
| **Motor RAG / IA** | **Python** (Microservicio Worker) + **LangChain** | El ecosistema Python es más maduro y rápido para implementar el RAG (chunking, embeddings, retrieval) y es la base para futuros agentes complejos (LangGraph). |
| **Base de Datos (General y Vectorial)** | **PostgreSQL + `pgvector`** | Simplifica el *stack* de DevOps. Utiliza una única base de datos para almacenar usuarios, metadatos y *embeddings* de vectores, cumpliendo con el requisito de aislamiento por empresa. |

---

## 2. Módulos y Funcionalidad Mínima del MVP (4 Semanas)

El foco está en entregar el **Módulo I y II (La Inteligencia)** y el **Módulo III (La Interfaz de Usuario)**.

### Módulos Críticos para el MVP (4 Semanas)

| Módulo | Componente Clave | Mínimo Requerido |
| :--- | :--- | :--- |
| **I. Core RAG y Procesamiento** | **Ingesta y Procesamiento** | *Endpoint* que acepta **PDF, XLSX/DOCX**. *Worker* de Python que procesa (*chunking*, *embeddings*) y almacena en **PostgreSQL + `pgvector` con aislamiento por `Tenant-ID`**. |
| **II. Lógica de Razonamiento (IA)** | **Razonamiento y Frameworks** | Flujo RAG que recupera contexto. **Ingeniería de *Prompting*** especializada en PYMEs y toma de decisiones para forzar la respuesta estructurada (Opciones, Recomendación, Mini Plan de Acción). |
| **III. Interfaz de Usuario (Frontend)** | **Landing Page** | Diseño nivel Lovable, construido con **shadcn/ui**. Debe ser **multi-idioma (ES/EN)**, usando i18n de Next.js. |
| | **Chat Ejecutivo** | Chat simple y funcional que muestra la interacción y, crucialmente, las **citas a los documentos** que respaldan la respuesta. |
| | **Autenticación** | Registro, Login y gestión de cuenta/perfil básica. |
| **IV. Suscripciones (Mínimo)** | **Gestión de Estado** | Un campo en la BD (`subscription_status`) para activar/desactivar el acceso. **La activación se realiza manualmente** por el administrador a través de *endpoints* de la API (no hay pasarela de pagos integrada). |

### Frameworks de IA para el MVP

| Categoría | Framework | Propósito en el MVP |
| :--- | :--- | :--- |
| **RAG** | **LangChain (Python)** | Implementar de forma rápida la tubería RAG (Loaders, Splitters, Retrievers). |
| **Agentes** | **LangChain** (Agentes básicos) | Suficiente para el flujo lineal de RAG. |
| **Modelos LLM/Embeddings** | **OpenAI / Gemini** (A definir) | Se utilizarán los créditos disponibles de OpenAI para acelerar la prueba inicial; la arquitectura está preparada para migrar a otros proveedores (Gemini) en el futuro. |

---

## 3. Exclusiones y Alcance de la Fase 2 (Post-MVP)

Para asegurar el plazo de 4 semanas, las siguientes funcionalidades **se excluyen del MVP** y se posponen a la Fase 2:

| Componente | Justificación de Exclusión |
| :--- | :--- |
| **Benchmarking de Competencia** | La complejidad de recolectar, estandarizar y cargar datos de empresas públicas españolas (Registro Mercantil) es un riesgo de tiempo y consistencia de datos que requiere un esfuerzo dedicado posterior. |
| **Módulo de Administración** | No se desarrollará un *frontend* o *backend* separado para el Admin. La gestión de clientes y el estado de suscripción se harán **manualmente** a través de *endpoints* protegidos por API en NestJS. |
| **Integración de Pagos** | La conexión con pasarelas (ej. Stripe) y la lógica de *webhooks* se pospone para simplificar el MVP al máximo. |
| **Multi-Agentes Avanzados** | La integración de **LangGraph** (o kits como Agent2Agent) para la orquestación de múltiples agentes se reserva para cuando el core RAG esté estable y se necesite extender la funcionalidad. |

---

## 4. Compromiso de Tiempo

Dada la dedicación de **4-6 horas/día (20-30 horas/semana)** y el objetivo de **4 semanas** (aproximadamente 80-120 horas en total), el proyecto solo puede enfocarse en el núcleo del RAG.

**Riesgo Crítico:** El tiempo disponible es muy ajustado. La clave del éxito en este plazo radica en el uso intensivo de **Claude Code** y las librerías seleccionadas para generar la mayor parte del código *boilerplate* y de integración, dejando al desarrollador la tarea de arquitectura, *prompting* avanzado y **revisión de la seguridad (aislamiento de datos)**.