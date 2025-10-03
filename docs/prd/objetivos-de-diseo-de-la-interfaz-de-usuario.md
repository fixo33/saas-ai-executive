# Objetivos de Diseño de la Interfaz de Usuario

## Visión General de la Experiencia de Usuario (UX)

La interfaz debe sentirse como una conversación con un asesor estratégico de confianza que ha estudiado a fondo el contexto interno de la empresa. La experiencia enfatiza la transparencia y la confianza: cada recomendación de IA está respaldada por citas visibles a documentos reales. El diseño equilibra sofisticación profesional (adecuada para ejecutivos) con simplicidad (accesible para propietarios de pymes no técnicos). La interfaz de chat aprovecha AI SDK Elements para patrones de interacción optimizados, con respuestas en streaming que transmiten una sensación de pensamiento en tiempo real y referencias documentales mostradas de forma destacada para generar confianza en las recomendaciones.

## Paradigmas Clave de Interacción

- **Flujo centrado en documentos:** Los usuarios comienzan subiendo documentos de la empresa antes de iniciar conversaciones estratégicas, estableciendo el contexto desde el principio.
- **Confianza basada en citas:** Cada respuesta de IA muestra de forma destacada las citas a los documentos fuente, con funcionalidad de clic para ver, haciendo transparente el razonamiento.
- **Formato estructurado de respuesta:** Las respuestas siguen un patrón consistente (Opciones → Recomendación → Plan de Acción) en lugar de texto libre, facilitando la lectura de los insights estratégicos.
- **Inteligencia en streaming:** Las respuestas de IA se transmiten token por token usando el streaming de AI SDK, generando engagement y mostrando que la IA está "pensando".
- **Flexibilidad de idioma:** Cambio de idioma fluido entre español e inglés sin recargar la página, respetando la preferencia del usuario durante toda la sesión.

## Pantallas y Vistas Principales

- **Página de inicio:** Propuesta de valor, video demo, contenido bilingüe, CTA claro para registro.
- **Registro/Inicio de sesión:** Autenticación por email/contraseña con asignación de empresa/tenant.
- **Panel de carga de documentos:** Subida de archivos con drag-and-drop, estado de procesamiento en tiempo real, lista de documentos subidos con metadatos.
- **Interfaz de chat estratégico:** Vista principal de conversación con chat potenciado por AI SDK Elements, respuestas en streaming, visualización de citas y historial de mensajes.
- **Visor de documentos/Panel de citas:** Ventana emergente o barra lateral que muestra las secciones referenciadas de los documentos al hacer clic en una cita.
- **Perfil de usuario/Ajustes:** Gestión básica de perfil, selector de idioma, visualización del estado de suscripción.

## Accesibilidad: WCAG AA

El MVP apunta a cumplir con WCAG 2.1 Nivel AA para garantizar accesibilidad a ejecutivos de pymes con diversas necesidades. Áreas clave: navegación por teclado en el chat, contraste de color suficiente en citas/enlaces, soporte para lectores de pantalla en respuestas en streaming e indicadores de foco claros en toda la interfaz.

## Branding

El diseño debe transmitir confianza, profesionalismo e inteligencia, adecuado para ejecutivos de negocios. Utilizar componentes shadcn/ui como base para lograr una estética moderna y pulida sin trabajo de diseño personalizado. La paleta de colores debe ser profesional (azules/grises que sugieren fiabilidad e inteligencia) con colores de acento para citas y CTAs. La tipografía debe ser limpia y legible (fuentes del sistema o fuentes web profesionales). Sensación general: "panel ejecutivo" combinado con "IA conversacional": sofisticado pero accesible.

## Dispositivos y Plataformas Objetivo: Web Responsive

El MVP prioriza navegadores web de escritorio y tablet (diseño responsivo), con un layout amigable para móviles. El caso de uso principal son ejecutivos trabajando desde ordenadores de oficina o tablets. La optimización móvil es secundaria, pero la interfaz debe seguir siendo funcional en dispositivos móviles para acceso rápido. No se incluyen apps móviles nativas en el alcance del MVP.

---
