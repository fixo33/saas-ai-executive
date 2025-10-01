# Project Brief: Asistente Ejecutivo de IA para PYMEs

---

## Resumen Ejecutivo

**Asistente Ejecutivo de IA para PYMEs** es una plataforma SaaS que proporciona razonamiento estratégico y apoyo en la toma de decisiones a pequeñas y medianas empresas (PYMEs) a través de una interfaz conversacional impulsada por IA. La plataforma analiza documentos específicos de la empresa para ofrecer perspectivas estratégicas contextualizadas, recomendaciones y planes de acción.

**Problema:** Las PYMEs españolas carecen de acceso a asesoramiento estratégico a nivel ejecutivo que sea asequible y que entienda el contexto y los documentos específicos de su negocio.

**Mercado Objetivo:** PYMEs de habla hispana que buscan apoyo en la toma de decisiones estratégicas sin contratar consultores caros.

**Propuesta de Valor:** Un asistente de IA impulsado por RAG que proporciona razonamiento estratégico basado en los propios documentos internos de la empresa, ofreciendo respuestas estructuradas con opciones, recomendaciones y mini-planes accionables.

---

## Planteamiento del Problema

### Estado Actual y Puntos de Dolor

Las PYMEs españolas enfrentan desafíos significativos en la toma de decisiones estratégicas:

- **Falta de asesoramiento estratégico asequible:** Contratar consultores de gestión o asesores ejecutivos es prohibitivo en costos para la mayoría de las PYMEs.
- **Conciencia de contexto limitada:** Las herramientas de IA genéricas no pueden proporcionar recomendaciones adaptadas a las circunstancias, cultura o decisiones históricas específicas de la empresa.
- **Fragmentación de la información:** La información crítica del negocio está dispersa en PDFs, hojas de cálculo y documentos sin una inteligencia centralizada.
- **Parálisis en la toma de decisiones:** Los dueños de negocios luchan por sintetizar múltiples puntos de datos y perspectivas al tomar decisiones estratégicas.

### Impacto del Problema

Sin un apoyo estratégico adecuado, las PYMEs experimentan:
- Oportunidades de crecimiento perdidas debido a una toma de decisiones reactiva en lugar de proactiva.
- Ejecución de estrategia inconsistente en toda la organización.
- Dificultad para validar hipótesis de negocio antes de comprometer recursos.
- Pérdida de tiempo buscando en documentos históricos precedentes relevantes.

### Por Qué las Soluciones Existentes no son Suficientes

Las soluciones actuales son inadecuadas:
- **Chatbots de IA genéricos** carecen de contexto específico de la empresa y no pueden hacer referencia a documentos internos.
- **Herramientas de inteligencia de negocio** se centran en la visualización de datos pero no proporcionan razonamiento estratégico.
- **Sistemas de gestión de documentos** almacenan archivos pero no extraen conocimientos accionables.
- **Servicios de consultoría** son caros, lentos y no escalan para un apoyo continuo en la toma de decisiones.

### Urgencia e Importancia

La transformación digital post-pandemia ha creado una urgencia:
- Las PYMEs deben tomar decisiones estratégicas más rápidas en mercados volátiles.
- La adopción de IA se está acelerando entre los competidores.
- Los primeros en adoptar estrategias asistidas por IA obtienen ventajas competitivas.
- La base tecnológica (LLMs, RAG) está lo suficientemente madura para su uso en producción.

---

## Solución Propuesta

### Concepto Central

Un **Asistente Ejecutivo de IA** que actúa como un asesor estratégico siempre disponible, profundamente familiarizado con el contexto interno de la empresa a través de la tecnología RAG (Generación Aumentada por Recuperación).

### Cómo Funciona

1. **Inteligencia de Documentos:** Las empresas suben sus documentos internos (planes de negocio, informes financieros, documentos de estrategia, actas de reuniones).
2. **RAG Contextual:** Un motor de IA basado en Python procesa los documentos en embeddings, permitiendo la búsqueda semántica en el conocimiento de la empresa.
3. **Razonamiento Estratégico:** El LLM analiza el contexto recuperado y aplica marcos estratégicos para generar perspectivas.
4. **Respuestas Estructuradas:** Cada respuesta incluye:
   - Múltiples opciones estratégicas con sus ventajas y desventajas.
   - Una recomendación clara con su justificación.
   - Un mini-plan de acción con los siguientes pasos.
   - **Citas a los documentos fuente** que respaldan el razonamiento.

### Diferenciadores Clave

- **Razonamiento basado en documentos:** A diferencia de la IA genérica, las respuestas están respaldadas por los documentos reales de la empresa con citas verificables.
- **Prompting optimizado para PYMEs:** Ingeniería de prompts especializada y diseñada para los desafíos estratégicos de las pequeñas empresas.
- **Arquitectura de aislamiento de inquilinos (tenant isolation):** Diseño multi-inquilino seguro que garantiza una separación completa de los datos entre empresas.
- **Microservicios híbridos:** Python para la velocidad de la IA + NestJS para la robustez de la web, diseñado para una futura expansión multi-agente.

### Por Qué Esto Tendrá Éxito

1. **Momento tecnológico:** Los LLMs + RAG han alcanzado la madurez para producción.
2. **Brecha de mercado:** Ninguna solución existente combina razonamiento estratégico + fundamentación en documentos + asequibilidad para PYMEs.
3. **Validación rápida:** Un cronograma de MVP de 4 semanas permite una retroalimentación rápida del mercado.
4. **Arquitectura escalable:** Construida para una futura expansión (sistemas multi-agente, flujos de trabajo avanzados).
5. **Aceleración del desarrollo:** Aprovechando Claude Code, LangChain y shadcn/ui para una máxima velocidad.

### Visión de Alto Nivel

Transformar cómo las PYMEs toman decisiones estratégicas democratizando el acceso a un razonamiento ejecutivo impulsado por IA que "conoce" la empresa tan bien como lo haría un asesor veterano.

---

## Usuarios Objetivo

### Segmento de Usuario Principal: Propietarios y Ejecutivos de PYMEs (Mercado Español)

**Perfil Demográfico/Firmográfico:**
- **Tamaño de la empresa:** 10-250 empleados
- **Geografía:** España (mercado inicial)
- **Industrias:** Servicios profesionales, tecnología, retail, manufactura
- **Tomadores de decisiones:** CEOs, Fundadores, Gerentes Generales, Directores de Estrategia
- **Idioma:** Español principal, Inglés secundario
- **Conocimiento tecnológico:** Cómodos con herramientas SaaS, curiosos sobre la IA

**Comportamientos y Flujos de Trabajo Actuales:**
- Toman decisiones estratégicas basadas en la experiencia, la intuición y un análisis de datos limitado.
- Mantienen la información del negocio en Google Drive, Dropbox, archivos locales.
- Ocasionalmente contratan consultores para decisiones importantes (caro, infrecuente).
- Usan ChatGPT o similar para preguntas generales pero no pueden alimentar el contexto de la empresa.
- Luchan por conseguir la alineación del equipo en la dirección estratégica.

**Necesidades y Puntos de Dolor Específicos:**
- "Necesito una segunda opinión sobre esta estrategia, pero los consultores son demasiado caros".
- "Sé que discutimos esto hace 6 meses, pero ¿dónde está ese documento?".
- "Quiero que la IA me ayude, pero no sabe nada sobre MI empresa".
- "Necesito ver la evidencia detrás de las recomendaciones, no solo confiar ciegamente".

**Metas que Intentan Alcanzar:**
- Tomar mejores decisiones estratégicas más rápido.
- Validar hipótesis de negocio antes de comprometer recursos.
- Extraer conocimientos de documentos y decisiones históricas.
- Obtener un análisis estructurado de situaciones de negocio complejas.
- Construir una memoria institucional que sobreviva a la rotación de empleados.

---

## Metas y Métricas de Éxito

### Objetivos de Negocio

- **Validación del MVP (4 semanas):** Lanzar una interfaz funcional de RAG + Chat que demuestre la propuesta de valor central.
- **Adquisición de Primeros Adoptantes (Semanas 5-8):** Incorporar a 3-5 PYMEs españolas para pruebas piloto.
- **Prueba de Propuesta de Valor (Semanas 9-12):** Alcanzar una satisfacción del usuario del 60%+ de que las recomendaciones de la IA son "útiles" o "muy útiles".
- **Validación de Ingresos (Mes 4):** Convertir a 2+ usuarios piloto en clientes de pago con activación manual de la suscripción.

### Métricas de Éxito del Usuario

- **Compromiso:** Los usuarios hacen un promedio de 10+ preguntas estratégicas por semana.
- **Cobertura de documentos:** La empresa promedio sube 15+ documentos en el primer mes.
- **Confianza en las citas:** Los usuarios hacen clic en los documentos fuente más del 40% de las veces.
- **Uso recurrente:** 70%+ de uso activo semanal entre las empresas incorporadas.
- **Calidad de la recomendación:** Calificación de 3.5+ estrellas (de 5) sobre la utilidad de la respuesta.

### Indicadores Clave de Rendimiento (KPIs)

- **Puntuación de Calidad de RAG:** Precisión de recuperación >70% (fragmentos relevantes en los 5 primeros resultados).
- **Tiempo de Respuesta:** Respuestas del chat generadas en <8 segundos (p95).
- **Disponibilidad del Sistema:** 99%+ de disponibilidad durante el horario comercial.
- **Procesamiento de Documentos:** La ingesta de PDF/DOCX se completa en <2 minutos por documento.
- **Aislamiento de Datos:** Cero incidentes de fuga de datos entre inquilinos (crítico para la seguridad).

---

## Alcance del MVP

### Características Principales (Imprescindibles)

- **Carga y Procesamiento de Documentos:**
  - Aceptar formatos de archivo PDF, XLSX, DOCX a través de la interfaz web.
  - Un worker de Python procesa los documentos (fragmentación, embeddings).
  - Almacenar en PostgreSQL + pgvector con estricto aislamiento de inquilinos (`tenant_id`).
  - Mostrar el progreso de la carga y el estado del procesamiento.

- **Chat Estratégico Impulsado por RAG:**
  - Interfaz conversacional usando **AI SDK Elements** (componentes especializados para chat de IA: `useChat`, streaming, markdown rendering) construidos sobre shadcn/ui
  - Recuperación de contexto desde los embeddings de documentos específicos de la empresa.
  - El LLM genera respuestas estructuradas (Opciones + Recomendación + Plan de Acción).
  - **Citas de documentos** mostradas con cada respuesta (referencias clicables) - usar componentes de AI Elements para display optimizado
  - Streaming de respuestas en tiempo real (AI SDK maneja chunks del LLM)
  - Persistencia del historial de chat por sesión de usuario.

- **Soporte Multi-idioma:**
  - Interfaz de usuario en español e inglés usando i18n de Next.js.
  - Selector de idioma en la interfaz.
  - El LLM responde en el idioma seleccionado por el usuario.

- **Autenticación y Gestión de Usuarios:**
  - Registro e inicio de sesión con correo electrónico/contraseña.
  - Gestión básica del perfil de usuario.
  - Gestión de sesiones y tokens JWT.
  - Asignación de empresa/inquilino durante el registro.

- **Gestión Manual de Suscripciones:**
  - Campo en la base de datos `subscription_status` (activo/inactivo).
  - Endpoints de API de administrador para activar/desactivar cuentas.
  - Control de acceso: bloquear el chat para suscripciones inactivas.
  - *Sin integración de pasarela de pago en el MVP*.

- **Página de Aterrizaje (Landing Page):**
  - Diseño profesional usando shadcn/ui (calidad tipo Lovable).
  - Multi-idioma (ES/EN).
  - Propuesta de valor clara y llamada a la acción (CTA).
  - Vídeo de demostración o capturas de pantalla.

### Fuera del Alcance del MVP

- Módulo de benchmarking de competidores (riesgo de complejidad de datos).
- Panel de administración (usar endpoints de API manualmente).
- Integración de pasarela de pago (webhooks de Stripe).
- Orquestación avanzada multi-agente (LangGraph).
- Aplicaciones nativas móviles.
- API para integraciones de terceros.
- Panel de análisis avanzado.
- Funciones de colaboración en tiempo real.
- Versionado de documentos y seguimiento de cambios.

### Criterios de Éxito del MVP

**El MVP es exitoso si:**
1. Una PYME española puede registrarse, subir 10 documentos y recibir recomendaciones estratégicas basadas en esos documentos en 30 minutos.
2. Las respuestas incluyen citas verificables al material fuente.
3. El sistema mantiene un aislamiento completo de los datos (sin fugas entre inquilinos).
4. 3+ usuarios piloto confirman que "esto es más útil que ChatGPT genérico para mi negocio".
5. La base técnica soporta la expansión a una arquitectura multi-agente en la Fase 2.

---

## Visión Post-MVP

### Características de la Fase 2 (Semanas 5-12)

- **Integración de Pago Automatizada:** Integración con Stripe con manejo de webhooks para el ciclo de vida de la suscripción.
- **Panel de Administración:** Panel basado en web para gestionar usuarios, ver análisis de uso y moderar contenido.
- **Benchmarking de Competidores:** Integración con datos del Registro Mercantil español para contexto competitivo.
- **Tipos de Documentos Mejorados:** Soporte para correos electrónicos, exportaciones de Slack, exportaciones de CRM.
- **Recuperación Avanzada:** Búsqueda híbrida (semántica + por palabra clave), re-ranking, expansión de consultas.
- **Memoria de Conversación:** Retención de contexto multi-sesión y manejo de preguntas de seguimiento.

### Visión a Largo Plazo (6-12 meses)

- **Orquestación Multi-Agente:** Sistema de agentes basado en LangGraph para flujos de trabajo complejos:
  - Agente de investigación de mercado.
  - Agente de análisis financiero.
  - Agente de planificación estratégica.
  - Agente de seguimiento de la ejecución.
- **Perspectivas Proactivas:** La IA presenta recomendaciones sin consultas explícitas.
- **Ecosistema de Integración:** Conectar con Google Drive, Notion, Slack, software de contabilidad.
- **Capacidad de Marca Blanca (White-Label):** Las consultorías pueden desplegar versiones con su propia marca para clientes.
- **Especialización por Industria:** Prompting y marcos específicos para verticales (startups tecnológicas, retail, servicios profesionales).

### Oportunidades de Expansión

- **Geográfica:** Expandirse a mercados de habla hispana en LATAM (México, Argentina, Colombia).
- **Nivel Empresarial (Enterprise):** Empresas más grandes (250-1000 empleados) con seguridad/cumplimiento avanzados.
- **Canal de Socios:** Asociaciones de reventa con consultores de negocio y aceleradoras.
- **Producto API:** Incrustar el razonamiento estratégico en otro software empresarial.
- **Formación/Talleres:** Cursos de "Estrategia Asistida por IA" para ejecutivos de PYMEs.

---

## Consideraciones Técnicas

### Requisitos de la Plataforma

- **Plataformas Objetivo:** Web (escritorio y tableta responsivos, amigable para móviles).
- **Soporte de Navegador/SO:** Navegadores modernos (Chrome, Firefox, Safari, Edge) - últimas 2 versiones.
- **Requisitos de Rendimiento:**
  - Carga de página: <2s (First Contentful Paint).
  - Respuesta del chat: <8s (p95).
  - Procesamiento de documentos: <2min por PDF/DOCX.
  - Usuarios concurrentes: Soportar 50+ sesiones de chat simultáneas.

### Preferencias Tecnológicas

> **Nota para Arquitecto y Desarrollador:** Consultar documentación oficial usando los Context7 IDs proporcionados. Utilizar los CLIs oficiales de cada framework para scaffolding de proyectos y generación de componentes (ej: `npx create-next-app`, `nest generate`, `shadcn-ui add`).

**Frontend:**
- **Framework:** Next.js 15+ (App Router)
  - **Context7 ID:** `websites/nextjs`
  - **CLI:** `npx create-next-app@latest` para inicialización del proyecto
- **Componentes de UI:** shadcn/ui (primitivas de Radix UI)
  - **Context7 ID:** `websites/ui_shadcn`
  - **CLI:** `npx shadcn-ui@latest init` y `npx shadcn-ui@latest add [component]`
- **Utilidades:** AI SDK Elements para patrones de UI específicos de IA
  - **Context7 ID:** `websites/ai-sdk_dev_elements`
  - **Uso:** Componentes pre-construidos para chat streams, markdown rendering, citation displays
- **Estilos:** Tailwind CSS (incluido con Next.js y shadcn/ui)
- **Gestión de Estado:** React Context + Server Components
- **i18n:** next-intl o next-i18next

**Backend:**
- **API Gateway:** NestJS + TypeScript
  - **Context7 ID:** `websites/nestjs`
  - **CLI:** `npm i -g @nestjs/cli` y `nest new [project]`, `nest generate module/controller/service`
- **Arquitectura:** Microservicios modulares (capa de API + worker de IA en Python)
- **Autenticación:** Tokens JWT, Passport.js
- **Tiempo Real:** WebSockets o Server-Sent Events para streaming del chat
- **Diseño de API:** RESTful + consideración de GraphQL para el futuro

**Motor de IA (Microservicio en Python):**
- **Framework RAG:** LangChain
  - **Context7 ID:** `websites/python_langchain`
  - **Uso:** Document loaders, text splitters, vector store integrations, retrievers
- **Proveedor de LLM:** OpenAI GPT-5 (modelo lanzado en septiembre 2025)
  - **Modelo:** `gpt-5` (última versión estable)
  - **Uso:** Razonamiento estratégico y generación de respuestas estructuradas
- **Embeddings:** OpenAI Embeddings
  - **Modelo:** `text-embedding-3-large` (mayor precisión para documentos de negocio en español)
  - **Dimensiones:** 3072 (configurable a 1536 para optimización)
- **Framework de Agentes:** LangChain Agents (básico), LangGraph (Fase 2)

**Base de Datos:**
- **Primaria:** PostgreSQL 15+.
- **Almacén de Vectores:** Extensión pgvector (en la misma instancia de PostgreSQL).
- **ORM:** Prisma (NestJS) + SQLAlchemy (Python).
- **Caché:** Redis (consideración futura para caché de sesión/consultas).

**Alojamiento/Infraestructura:**
- **Despliegue:** Contenedores Docker, orquestados a través de Docker Compose (MVP) o Kubernetes (futuro).
- **Proveedor de Nube:** DigitalOcean, AWS, o Vercel (Next.js) + Railway (backend) para un despliegue rápido.
- **CI/CD:** GitHub Actions.
- **Monitorización:** Registro básico inicialmente, Sentry para seguimiento de errores.

### Consideraciones de Arquitectura

**Estructura del Repositorio:**
- **Monorepo** con paquetes separados:
  - `/apps/web` - Frontend de Next.js.
  - `/apps/api` - Backend de NestJS.
  - `/apps/ai-worker` - Motor RAG en Python.
  - `/packages/shared` - Tipos y utilidades compartidas.

**Arquitectura de Servicios:**
- **Microservicios Híbridos:**
  - NestJS maneja las solicitudes HTTP, autenticación, gestión de sesiones.
  - El worker de Python maneja el procesamiento de documentos y las consultas RAG.
  - Comunicación a través de API REST o cola de mensajes (RabbitMQ/BullMQ en el futuro).
- **Aislamiento de Inquilinos:** Cada consulta a la base de datos filtrada por `tenant_id` a nivel de ORM.
- **Ruta de Escalabilidad:** La arquitectura actual soporta una futura transición a microservicios completos + arquitectura orientada a eventos.

**Requisitos de Integración:**
- Almacenamiento de documentos: Sistema de archivos local (MVP) o almacenamiento compatible con S3 (futuro).
- API de LLM: API REST de OpenAI.
- Correo electrónico: SendGrid o AWS SES para correos transaccionales (registro, restablecimiento de contraseña).

**Seguridad/Cumplimiento:**
- **Aislamiento de Datos:** CRÍTICO - pgvector + seguridad a nivel de fila por `tenant_id`.
- **Autenticación:** Hashing seguro de contraseñas (bcrypt), JWT con expiración.
- **HTTPS:** Requerido para todo el tráfico de producción.
- **Validación de Entradas:** Validación estricta de la carga de archivos (tipo, límites de tamaño).
- **Preparación para GDPR:** Capacidad de eliminación de datos de usuario, política de privacidad.
- **Limitación de Tasa de API (Rate Limiting):** Prevenir el abuso de los endpoints de chat y carga.

---

## Restricciones y Supuestos

### Restricciones

**Presupuesto:**
- Limitado a herramientas de desarrollo gratuitas o de bajo costo.
- Créditos de API de OpenAI disponibles para pruebas iniciales.
- Presupuesto de alojamiento: <$100/mes para la fase de MVP.
- Sin presupuesto para recursos de diseño pagados (usar plantillas de shadcn/ui).

**Cronograma:**
- **Fecha límite estricta:** 4 semanas para un MVP funcional.
- **Tiempo de desarrollo:** 4-6 horas/día = 20-30 horas/semana.
- **Total de horas disponibles:** 80-120 horas.
- **Margen de riesgo:** Mínimo - el cronograma es extremadamente ajustado.

**Recursos:**
- **Equipo:** Un solo desarrollador (tú) + Claude Code para aceleración.
- **Activos existentes:** Brief inicial, claridad estratégica, conocimiento técnico.
- **Dependencias:** Confianza en Claude Code, LangChain y componentes de UI pre-construidos para la velocidad.

**Técnicas:**
- Debe usar PostgreSQL + pgvector (sin base de datos de vectores separada).
- Debe soportar el idioma español desde el primer día.
- Debe mantener una arquitectura que soporte una futura expansión multi-agente.
- No se puede comprometer la seguridad del aislamiento de inquilinos.

### Supuestos Clave

- Claude Code generará con éxito el 60-70% del código boilerplate y de integración.
- Los componentes RAG de LangChain están listos para producción y son estables.
- La API de OpenAI seguirá siendo accesible y los precios no cambiarán drásticamente.
- Los componentes de shadcn/ui cubrirán más del 90% de las necesidades de la UI sin diseño personalizado.
- Las PYMEs españolas están dispuestas a subir documentos sensibles a una nueva plataforma (se requiere construir confianza).
- La ingeniería de prompts básica ofrecerá un razonamiento estratégico "suficientemente bueno" para la validación del MVP.
- La gestión manual de suscripciones es aceptable para los primeros 5-10 clientes piloto.
- PostgreSQL + pgvector manejará la escala del MVP (<1000 documentos por inquilino).
- La transferencia de conocimiento entre Next.js y NestJS es mínima (ambos basados en TypeScript).

---

## Riesgos y Preguntas Abiertas

### Riesgos Clave

- **Riesgo de Cronograma:** 4 semanas es extremadamente agresivo; cualquier bloqueo (problemas de API, refactorización de la arquitectura) podría descarrilar el lanzamiento. **Mitigación:** Usar Claude Code al máximo, recortar el alcance sin piedad si es necesario, centrarse solo en la funcionalidad RAG principal.

- **Riesgo de Seguridad de Datos:** Una fuga de datos entre inquilinos sería catastrófica para la confianza de las PYMEs. **Mitigación:** Implementar el filtrado por `tenant_id` a nivel de ORM, pruebas de seguridad exhaustivas, revisión de código centrada en el aislamiento.

- **Riesgo de Calidad del LLM:** La calidad del razonamiento estratégico puede no cumplir con las expectativas del usuario sin un ajuste exhaustivo de los prompts. **Mitigación:** Empezar con prompts simples, iterar en base a la retroalimentación del piloto, preparar un posicionamiento de respaldo más simple de "Preguntas y Respuestas sobre documentos" si es necesario.

- **Riesgo de Adopción del Usuario:** Las PYMEs pueden no confiar en subir documentos sensibles a la plataforma MVP. **Mitigación:** Política de privacidad clara, opción de despliegue local para los primeros adoptantes, explicaciones transparentes sobre el manejo de datos.

- **Riesgo de Complejidad Técnica:** RAG + multi-idioma + aislamiento de inquilinos es complejo para un solo desarrollador en 4 semanas. **Mitigación:** Apoyarse fuertemente en bibliotecas probadas (LangChain), evitar implementaciones personalizadas, aplazar las optimizaciones a la Fase 2.

### Preguntas Abiertas

- ¿Qué proveedor de LLM (OpenAI vs. Gemini) ofrece una mejor relación costo/rendimiento para el razonamiento estratégico en español?
- ¿Cuál es la estrategia de fragmentación (chunking) óptima para documentos de negocio (basada en páginas, semántica, tamaño fijo)?
- ¿Cómo cuantificamos la "calidad del razonamiento estratégico" para la validación del MVP?
- ¿Deberíamos soportar actualizaciones/versionado de documentos en el MVP, o solo permitir la carga única?
- ¿Cuál es el número mínimo de documentos necesarios para obtener respuestas RAG valiosas?
- ¿Cómo manejamos documentos multilingües (mezcla de español e inglés)?
- ¿Qué flujo de autenticación: solo correo/contraseña, o añadir inicio de sesión social (Google)?

### Áreas que Necesitan Más Investigación

- **Tipos de documentos de las PYMEs españolas:** ¿Qué formatos usan realmente más? (¿PDF, DOCX, exportaciones de Google Docs?)
- **Benchmarks de ingeniería de prompts:** Probar 3-5 estructuras de prompts para la calidad del razonamiento estratégico antes de finalizar.
- **Rendimiento de pgvector:** Pruebas de carga con volúmenes de documentos realistas (100, 500, 1000 documentos por inquilino).
- **Validación de competidores:** Confirmar que ningún competidor directo ha lanzado una solución similar en el mercado español.
- **Selección del modelo de embedding:** Comparar embeddings de OpenAI vs. Gemini para texto de negocios en español.
- **Investigación de UI/UX:** Revisar 2-3 interfaces de chat de IA (Perplexity, Claude, ChatGPT) para patrones de visualización de citas.

---

## Apéndices

### A. Resumen de la Investigación

**Análisis del Brief Inicial (brief-inicial.md):**
- Decisión documentada sobre la pila tecnológica completa.
- Arquitectura híbrida (IA en Python + web en NestJS) validada por velocidad + escalabilidad.
- Priorización clara de módulos: núcleo RAG + UI de Chat + Autenticación solo para el MVP.
- Exclusiones explícitas definidas: benchmarking, panel de administración, pagos, agentes avanzados.

**Validación Tecnológica:**
- **LangChain:** Capacidades RAG maduras, probadas en producción.
- **pgvector:** Listo para producción, DevOps más simple que una BD de vectores separada.
- **shadcn/ui:** Componentes de alta calidad, desarrollo rápido de UI.
- **Next.js + NestJS:** Consistencia en TypeScript, aprovechamiento del conocimiento del equipo.

**Contexto de Mercado:**
- El mercado de PYMEs españolas está desatendido por herramientas estratégicas de IA.
- La IA genérica (ChatGPT) carece de la capacidad de basarse en documentos.
- Ventaja de tiempo: la tecnología LLM está madura pero el mercado aún es temprano.

### B. Aportes de los Interesados (Stakeholders)

**Desarrollador (Tú) - Restricciones Clave:**
- 4-6 horas/día disponibles para el desarrollo.
- Fuerte preferencia por TypeScript (NestJS, Next.js).
- Experiencia en Python para flujos de trabajo de IA/ML.
- Requisito: La arquitectura debe soportar una futura expansión multi-agente.

**Usuarios Objetivo (Supuestos):**
- Los dueños de negocios españoles quieren ayuda estratégica pero desconfían de la IA de "caja negra".
- Necesitan ver evidencia (citas) detrás de las recomendaciones.
- Valoran la velocidad y la accesibilidad por encima de la profundidad a nivel de consultor.

### C. Referencias

**Documentación Técnica (Context7 IDs para Consulta):**

*Para arquitecto y desarrollador: Usar estos IDs con Context7 para obtener documentación oficial actualizada*

**Frontend:**
- **Next.js:** Context7 ID `websites/nextjs`
  - Documentación oficial: https://nextjs.org/docs
  - CLI: `npx create-next-app@latest`
- **shadcn/ui:** Context7 ID `websites/ui_shadcn`
  - Documentación oficial: https://ui.shadcn.com/
  - CLI: `npx shadcn-ui@latest add [component]`
- **AI SDK Elements:** Context7 ID `websites/ai-sdk_dev_elements`
  - Documentación oficial: https://sdk.vercel.ai/docs/ai-sdk-ui/overview
  - Componentes para chat UI, streaming, markdown

**Backend:**
- **NestJS:** Context7 ID `websites/nestjs`
  - Documentación oficial: https://docs.nestjs.com/
  - CLI: `nest new [project]`, `nest generate [schematic]`

**AI/ML Stack:**
- **LangChain (Python):** Context7 ID `websites/python_langchain`
  - Documentación oficial: https://python.langchain.com/docs/
  - Guía RAG: https://python.langchain.com/docs/use_cases/question_answering/
- **OpenAI API:**
  - Modelo LLM: `gpt-5` (septiembre 2025)
  - Modelo Embeddings: `text-embedding-3-large`
  - Documentación: https://platform.openai.com/docs/

**Infraestructura:**
- **pgvector:** https://github.com/pgvector/pgvector
- **PostgreSQL:** https://www.postgresql.org/docs/

**Otros Recursos:**
- i18n de Next.js: https://nextjs.org/docs/app/building-your-application/routing/internationalization

**Contexto Estratégico:**
- Brief inicial del proyecto: `docs/brief-inicial.md`

---

## Próximos Pasos

### Acciones Inmediatas

1. **Revisar y aprobar este brief** - Confirmar que todas las secciones reflejan con precisión la visión del proyecto.
2. **Consultar documentación oficial** - El arquitecto y desarrollador deben usar los Context7 IDs proporcionados en la sección de Referencias (C) para obtener documentación actualizada de Next.js, NestJS, LangChain, shadcn/ui y AI SDK Elements.
3. **Configurar el entorno de desarrollo** - Inicializar la estructura del monorepo usando los CLIs oficiales:
   - `npx create-next-app@latest` para el frontend
   - `nest new [project]` para el backend
   - Configurar entorno Python con LangChain para el AI worker
4. **Crear un diagrama de arquitectura** - Representación visual de la arquitectura de microservicios híbridos.
5. **Hacer una prueba de concepto (spike) de la implementación de RAG** - Prototipo de 4 horas para validar el pipeline de LangChain + pgvector + OpenAI GPT-5 + text-embedding-3-large.
6. **Definir la estrategia de aislamiento de inquilinos** - Documentar la implementación exacta del filtrado por `tenant_id` en todas las consultas a la base de datos.
7. **Inicializar los repositorios del proyecto** - Repositorio de GitHub con la estructura de carpetas (`/apps/web`, `/apps/api`, `/apps/ai-worker`).
8. **Configurar la base de la UI** - Configurar boilerplate de Next.js + shadcn/ui (`npx shadcn-ui@latest init`) + AI SDK Elements + i18n.

### Traspaso al PM (Product Manager)

Este Project Brief proporciona el contexto completo para **Asistente Ejecutivo de IA para PYMEs**.

**Para el Product Manager (Siguiente Agente):**
Por favor, revisa este brief a fondo y comienza la creación del PRD (Documento de Requisitos del Producto). El PRD debe traducir este brief estratégico en especificaciones funcionales detalladas, historias de usuario y criterios de aceptación para el equipo de desarrollo.

**Áreas clave para el enfoque del PRD:**
- Flujos de usuario detallados (registro → carga de documentos → interacción en el chat).
- Requisitos de calidad de RAG y criterios de prueba.
- Especificaciones de UI/UX para la interfaz de chat y la visualización de citas.
- **Nota técnica:** Familiarízate con los Context7 IDs en la sección de Referencias (C) - el arquitecto y desarrollador consultarán estas tecnologías para implementación.
- Requisitos de seguridad para el aislamiento de inquilinos (crítico).
- Contratos de API entre los servicios de NestJS y Python.
- Especificaciones de comportamiento multi-idioma.

Trabaja a través de la plantilla del PRD sección por sección, pidiendo aclaraciones o sugiriendo mejoras según sea necesario.

---

**Versión del Documento:** 1.0
**Última Actualización:** 2025-09-30
**Autor:** Mary (Agente Analista de Negocios) + Desarrollador
**Estado:** Borrador para Revisión
