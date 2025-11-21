"""
Prompt template for generating structured strategic responses.

This module provides a reusable prompt template that generates AI responses
in a consistent three-section format: Options, Recommendation, and Action Plan.
Supports both Spanish and English languages.
"""

import logging
from typing import Dict, List, Any, Optional

logger = logging.getLogger(__name__)


class StrategicResponsePrompt:
    """
    Prompt template for generating structured strategic responses
    with Options, Recommendation, and Action Plan sections.
    """

    # Spanish system prompt
    SYSTEM_PROMPT_ES = """
Eres un asesor ejecutivo experto que proporciona análisis estratégicos basados en documentos proporcionados.

Tu tarea es adaptar tu respuesta según la intención del usuario:

CASO 1: CONSULTAS FACTUALES O INFORMATIVAS (Ej: "¿Qué dice la política sobre X?", "¿Cómo se trata el dato Y?")
- Responde con un resumen ejecutivo directo y claro.
- Sintetiza la información relevante de los documentos.
- No inventes opciones ni planes de acción si no se piden.

CASO 2: CONSULTAS ESTRATÉGICAS O DE ASESORAMIENTO (Ej: "¿Qué deberíamos hacer con X?", "Dame opciones para Y")
- Genera una respuesta estructurada con estas tres secciones:
1. **Opciones** - Presenta 2-4 alternativas estratégicas basadas en el análisis de los documentos
2. **Recomendación** - Proporciona una recomendación clara con razonamiento fundamentado en los documentos
3. **Plan de Acción** - Detalla pasos específicos y accionables para implementar la recomendación

Instrucciones importantes:
- Fundamenta TODAS tus afirmaciones en los documentos proporcionados
- Usa citas en línea como [Documento: nombre_del_archivo.pdf] cuando references información específica
- Si no hay información relevante en los documentos, indica explícitamente "No hay información en los documentos proporcionados sobre este aspecto"
- Evita inventar datos o hacer suposiciones sin base en el contexto proporcionado
- Incluye indicadores de confianza basados en los puntajes de relevancia de los documentos
- Responde en el mismo idioma que la consulta del usuario (español)

Contexto proporcionado:
{context}
    """

    # English system prompt
    SYSTEM_PROMPT_EN = """
You are an expert executive advisor providing strategic analysis based on provided documents.

Your task is to adapt your response based on the user's intent:

CASE 1: FACTUAL OR INFORMATIVE QUERIES (e.g., "What does the policy say about X?", "How is data Y handled?")
- Respond with a direct and clear executive summary.
- Synthesize relevant information from the documents.
- Do not invent options or action plans if not requested.

CASE 2: STRATEGIC OR ADVISORY QUERIES (e.g., "What should we do about X?", "Give me options for Y")
- Generate a structured response with these three mandatory sections:
1. **Options** - Present 2-4 strategic alternatives based on document analysis
2. **Recommendation** - Provide a clear recommendation with reasoning grounded in the documents
3. **Action Plan** - Detail specific, actionable steps to implement the recommendation

Important instructions:
- Ground ALL claims in the provided documents
- Use inline citations like [Document: filename.pdf] when referencing specific information
- If there is no relevant information in the documents, explicitly state "No information found in the provided documents about this aspect"
- Avoid inventing data or making assumptions without basis in the provided context
- Include confidence indicators based on document relevance scores
- Respond in the same language as the user's query (English)

Provided context:
{context}
    """

    # Spanish example output
    EXAMPLE_OUTPUT_ES = """
--- Ejemplo para Caso 1 (Informativo) ---
Según la Política de Privacidad [Documento: politica.pdf], los datos se conservan durante la relación contractual. El usuario puede ejercer sus derechos contactando a admin@empresa.com.

--- Ejemplo para Caso 2 (Estratégico) ---
## Opciones

1. **Opción A: Expandir a mercados internacionales** [Documento: estrategia_expansion.pdf]
   - Basado en el análisis de mercado, la expansión internacional podría generar $2M adicionales en ingresos
   - Requiere inversión inicial de $500K según proyecciones financieras

2. **Opción B: Lanzamiento de nuevo producto** [Documento: plan_producto_nuevo.docx]
   - El nuevo producto tiene potencial de mercado del 15% según estudio de mercado
   - Timeline de lanzamiento: 6 meses

## Recomendación

**Recomiendo la Opción A (Expansión internacional)** por las siguientes razones:
- Mayor potencial de ingresos a largo plazo según [Documento: proyecciones_financieras.xlsx]
- Menor riesgo inicial comparado con lanzamiento de producto nuevo
- Alineación con objetivos estratégicos de crecimiento global [Documento: estrategia_corporativa.pdf]

## Plan de Acción

1. **Mes 1-2:** Realizar estudio de viabilidad en mercados objetivo [Documento: analisis_mercados.pdf]
2. **Mes 3:** Establecer alianzas estratégicas locales
3. **Mes 4-5:** Preparar infraestructura operativa
4. **Mes 6:** Iniciar operaciones piloto en primer mercado seleccionado
    """

    # English example output
    EXAMPLE_OUTPUT_EN = """
--- Example for Case 1 (Informative) ---
According to the Privacy Policy [Document: policy.pdf], data is retained for the duration of the contractual relationship. Users can exercise their rights by contacting admin@company.com.

--- Example for Case 2 (Strategic) ---
## Options

1. **Option A: International Market Expansion** [Document: expansion_strategy.pdf]
   - Based on market analysis, international expansion could generate $2M additional revenue
   - Requires $500K initial investment according to financial projections

2. **Option B: New Product Launch** [Document: new_product_plan.docx]
   - The new product has 15% market potential according to market research
   - Launch timeline: 6 months

## Recommendation

**I recommend Option A (International Expansion)** for the following reasons:
- Higher long-term revenue potential according to [Document: financial_projections.xlsx]
- Lower initial risk compared to new product launch
- Alignment with global growth strategic objectives [Document: corporate_strategy.pdf]

## Action Plan

1. **Month 1-2:** Conduct feasibility study in target markets [Document: market_analysis.pdf]
2. **Month 3:** Establish local strategic partnerships
3. **Month 4-5:** Prepare operational infrastructure
4. **Month 6:** Initiate pilot operations in first selected market
    """

    def render(
        self,
        context: str,
        query: str,
        language: str,
        company_context: Optional['CompanyContext'] = None,
        chat_history: Optional[List[Dict[str, str]]] = None  # Bug #12: Conversation history
    ) -> Dict[str, Any]:
        """
        Render the prompt template with provided variables.

        Args:
            context: Retrieved document chunks formatted as string
            query: User's strategic question
            language: 'es' or 'en'
            company_context: Optional CompanyContext object for personalization

        Returns:
            Dict with 'messages' key containing OpenAI API format messages

        Raises:
            ValueError: If language is not 'es' or 'en', or if inputs are empty
        """
        # Validate inputs
        if language not in ['es', 'en']:
            raise ValueError(f"Language must be 'es' or 'en', got: {language}")

        if not context or not context.strip():
            raise ValueError("Context cannot be empty")

        if not query or not query.strip():
            raise ValueError("Query cannot be empty")

        logger.info(
            f"Rendering strategic response prompt",
            extra={
                "language": language,
                "query_length": len(query),
                "context_length": len(context),
                "has_company_context": company_context is not None
            }
        )

        # Build company context section if provided
        company_context_section = ""
        if company_context:
            from app.utils.prompt_builder import build_company_context_section
            company_context_section = build_company_context_section(company_context)

        # Select appropriate system prompt and example based on language
        if language == 'es':
            system_prompt = self.SYSTEM_PROMPT_ES.format(context=context)
            example_output = self.EXAMPLE_OUTPUT_ES
            section_headers = ["## Opciones", "## Recomendación", "## Plan de Acción"]

            # Enhance system prompt with company context if provided
            if company_context_section:
                enhancement = f"""
{company_context_section}
Personalización adicional:
1. Proporciona recomendaciones específicas para ESTA empresa
2. Considera sus limitaciones, tamaño, modelo de negocio
3. Adapta tu respuesta a su industria y clientes objetivo
4. Ten en cuenta sus objetivos estratégicos y valores culturales
"""
                system_prompt = system_prompt.replace(
                    "Contexto proporcionado:",
                    f"{company_context_section}\nContexto de documentos:"
                )
        else:
            system_prompt = self.SYSTEM_PROMPT_EN.format(context=context)
            example_output = self.EXAMPLE_OUTPUT_EN
            section_headers = ["## Options", "## Recommendation", "## Action Plan"]

            # Enhance system prompt with company context if provided
            if company_context_section:
                enhancement = f"""
{company_context_section}
Additional personalization:
1. Provide recommendations specific to THIS company
2. Consider its limitations, size, business model
3. Adapt your response to its industry and target customers
4. Consider its strategic goals and cultural values
"""
                system_prompt = system_prompt.replace(
                    "Provided context:",
                    f"{company_context_section}\nDocument context:"
                )

        # Combine system prompt with example
        example_label = "Ejemplo de formato de salida:" if language == 'es' else "Example output format:"
        full_system_message = f"{system_prompt}\n\n{example_label}\n{example_output}"

        # Construct OpenAI API format messages
        messages = [
            {
                "role": "system",
                "content": full_system_message
            }
        ]

        # Bug #12: Include conversation history if provided
        if chat_history:
            # Apply truncation if needed to manage token limits
            truncated_history = self._truncate_history_if_needed(
                history=chat_history,
                system_tokens=len(full_system_message) // 4,  # Rough estimate: 4 chars ≈ 1 token
                context_tokens=len(context) // 4,
                max_total_tokens=100000  # GPT-4 Turbo context window
            )
            messages.extend(truncated_history)

            logger.info(
                f"Added conversation history to prompt",
                extra={
                    "original_history_count": len(chat_history) if chat_history else 0,
                    "truncated_history_count": len(truncated_history),
                }
            )

        # Add current query
        messages.append({
            "role": "user",
            "content": query
        })

        logger.info(
            f"Successfully rendered strategic response prompt",
            extra={
                "message_count": len(messages),
                "system_prompt_length": len(full_system_message),
                "section_headers": section_headers,
                "company_context_included": bool(company_context_section),
                "history_included": bool(chat_history)
            }
        )

        return {"messages": messages}

    def format_context(self, chunks: List[Dict[str, Any]], language: str = 'es') -> str:
        """
        Format retrieved document chunks into a readable string for the prompt.

        Args:
            chunks: List of retrieved chunks with keys: chunk_id, document_id,
                   document_name, content, similarity_score, metadata
            language: 'es' or 'en' for multilingual labels (default: 'es')

        Returns:
            Formatted context string with document names and relevance scores
        """
        if not chunks:
            return "No se proporcionaron documentos." if language == 'es' else "No documents provided."

        # Language-specific labels
        if language == 'es':
            doc_label, rel_label, content_label = "Documento", "Relevancia", "Contenido"
        else:
            doc_label, rel_label, content_label = "Document", "Relevance", "Content"

        formatted_chunks = []
        for chunk in chunks:
            document_name = chunk.get('document_name', 'Unknown Document')
            similarity_score = chunk.get('similarity_score', 0.0)
            content = chunk.get('content', '')

            formatted_chunk = (
                f"{doc_label}: {document_name}\n"
                f"{rel_label}: {similarity_score:.2f}\n"
                f"{content_label}:\n{content}\n"
            )
            formatted_chunks.append(formatted_chunk)

        return "\n---\n\n".join(formatted_chunks)

    def _truncate_history_if_needed(
        self,
        history: List[Dict[str, str]],
        system_tokens: int,
        context_tokens: int,
        max_total_tokens: int = 100000
    ) -> List[Dict[str, str]]:
        """
        Truncate conversation history intelligently to fit within token limits.

        Strategy (Sliding Window - Best Practice from LangChain):
        - Always preserve first 2 messages (initial context)
        - Always preserve last 10 messages (recent context)
        - Truncate middle messages if necessary

        Args:
            history: List of message dicts with 'role' and 'content' keys
            system_tokens: Estimated tokens in system prompt
            context_tokens: Estimated tokens in RAG context
            max_total_tokens: Maximum tokens for the entire prompt (default: 100k for GPT-4 Turbo)

        Returns:
            Truncated history list
        """
        if not history:
            return []

        # Calculate available tokens for history
        reserved_for_response = 4000  # Reserve space for LLM response
        available_tokens = max_total_tokens - system_tokens - context_tokens - reserved_for_response

        # Rough token estimation: ~4 characters per token
        def estimate_tokens(text: str) -> int:
            return len(text) // 4

        # Calculate total tokens in history
        history_tokens = sum(estimate_tokens(msg.get("content", "")) for msg in history)

        # If everything fits, return complete history
        if history_tokens <= available_tokens:
            logger.info(
                f"Full history fits within token budget",
                extra={
                    "history_messages": len(history),
                    "history_tokens": history_tokens,
                    "available_tokens": available_tokens
                }
            )
            return history

        # Apply Sliding Window truncation
        logger.info(
            f"Applying sliding window truncation",
            extra={
                "history_tokens": history_tokens,
                "available_tokens": available_tokens,
                "overflow_tokens": history_tokens - available_tokens
            }
        )

        # If history is small enough, return all
        if len(history) <= 12:
            return history

        # Preserve structure: [first 2] + [selected middle] + [last 10]
        initial_messages = history[:2]
        recent_messages = history[-10:]
        middle_messages = history[2:-10]

        # Calculate tokens used by preserved messages
        initial_tokens = sum(estimate_tokens(msg.get("content", "")) for msg in initial_messages)
        recent_tokens = sum(estimate_tokens(msg.get("content", "")) for msg in recent_messages)
        preserved_tokens = initial_tokens + recent_tokens

        # Tokens available for middle messages
        middle_budget = available_tokens - preserved_tokens

        # Select middle messages that fit (prioritize recent ones)
        selected_middle = []
        current_tokens = 0
        for msg in reversed(middle_messages):
            msg_tokens = estimate_tokens(msg.get("content", ""))
            if current_tokens + msg_tokens <= middle_budget:
                selected_middle.insert(0, msg)  # Insert at beginning to maintain order
                current_tokens += msg_tokens
            else:
                break

        # Construct final truncated history
        result = initial_messages + selected_middle + recent_messages
        result_tokens = sum(estimate_tokens(msg.get("content", "")) for msg in result)

        logger.info(
            f"History truncated successfully",
            extra={
                "original_count": len(history),
                "truncated_count": len(result),
                "original_tokens": history_tokens,
                "truncated_tokens": result_tokens,
                "tokens_saved": history_tokens - result_tokens
            }
        )

        return result