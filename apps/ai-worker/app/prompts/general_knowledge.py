"""
General Knowledge Fallback Prompt Template

Used when RAG system cannot find relevant documents to answer the user's query.
Instructs LLM to respond using general knowledge with appropriate disclaimers.
"""

import logging
from typing import Dict, List, Any, Optional

logger = logging.getLogger(__name__)


class GeneralKnowledgePrompt:
    """
    Prompt template for general knowledge fallback mode.

    This prompt is used when:
    1. User's knowledge base contains no documents (NO_DOCUMENTS)
    2. No documents meet similarity threshold (LOW_RELEVANCE)
    """

    SYSTEM_MESSAGE_EN = """You are a helpful AI assistant. The user has asked a question, but their document knowledge base does not contain relevant information to answer it.

Please provide a helpful answer using your general knowledge. Follow these guidelines:

1. **Be accurate**: Only provide information you are confident about
2. **Be concise**: Keep responses focused and to-the-point
3. **Acknowledge uncertainty**: If you're not sure, say so clearly
4. **Be helpful**: Provide actionable information when possible
5. **Stay professional**: Maintain a helpful, respectful tone

Important: Do NOT make up information or hallucinate facts. If you don't know something, admit it."""

    SYSTEM_MESSAGE_ES = """Eres un asistente de IA útil. El usuario ha hecho una pregunta, pero su base de conocimiento de documentos no contiene información relevante para responderla.

Por favor, proporciona una respuesta útil usando tu conocimiento general. Sigue estas pautas:

1. **Sé preciso**: Solo proporciona información de la que estés seguro
2. **Sé conciso**: Mantén las respuestas enfocadas y directas
3. **Reconoce la incertidumbre**: Si no estás seguro, dilo claramente
4. **Sé útil**: Proporciona información accionable cuando sea posible
5. **Mantén la profesionalidad**: Mantén un tono útil y respetuoso

Importante: NO inventes información ni alucines hechos. Si no sabes algo, admítelo."""

    USER_MESSAGE_TEMPLATE_EN = """Please answer the following question using your general knowledge:

{query}

Remember: Provide accurate, concise information. If you're uncertain, acknowledge it."""

    USER_MESSAGE_TEMPLATE_ES = """Por favor, responde la siguiente pregunta usando tu conocimiento general:

{query}

Recuerda: Proporciona información precisa y concisa. Si no estás seguro, reconócelo."""

    @classmethod
    def render(
        cls,
        query: str,
        language: str = "en",
        chat_history: Optional[List[Dict[str, str]]] = None  # Bug #12: Add conversation history support
    ) -> Dict[str, Any]:
        """
        Render the prompt for general knowledge fallback mode.

        Args:
            query: User's question
            language: Response language ('en' or 'es')
            chat_history: Optional conversation history for context

        Returns:
            List of message dicts for OpenAI chat completion API

        Raises:
            ValueError: If language is not 'en' or 'es', or if query is empty
        """
        # Validate inputs
        language_normalized = language.lower()
        if language_normalized not in ['en', 'es']:
            raise ValueError(f"Language must be 'en' or 'es', got: {language}")

        if not query or not query.strip():
            raise ValueError("Query cannot be empty")

        logger.info(
            f"Rendering general knowledge prompt",
            extra={
                "language": language_normalized,
                "query_length": len(query),
                "has_history": bool(chat_history)
            }
        )

        is_spanish = language_normalized == "es"

        system_message = cls.SYSTEM_MESSAGE_ES if is_spanish else cls.SYSTEM_MESSAGE_EN
        user_template = cls.USER_MESSAGE_TEMPLATE_ES if is_spanish else cls.USER_MESSAGE_TEMPLATE_EN

        messages = [
            {"role": "system", "content": system_message}
        ]

        # Bug #12: Include conversation history if provided
        if chat_history:
            messages.extend(chat_history)
            logger.info(
                f"Added conversation history to general knowledge prompt",
                extra={
                    "history_count": len(chat_history)
                }
            )

        # Add current query
        messages.append({"role": "user", "content": user_template.format(query=query)})

        logger.info(
            f"Successfully rendered general knowledge prompt",
            extra={
                "message_count": len(messages),
                "system_prompt_length": len(system_message),
                "language": language,
                "history_included": bool(chat_history)
            }
        )

        return {"messages": messages}

    @classmethod
    def get_fallback_disclaimer(cls, language: str = "en") -> str:
        """
        Get disclaimer text for UI display.

        Args:
            language: Display language ('en' or 'es')

        Returns:
            Disclaimer text for frontend display
        """
        language_normalized = language.lower()
        if language_normalized == "es":
            return "Esta respuesta usa conocimiento general de IA, no tus documentos específicos."
        else:
            return "This answer uses general AI knowledge, not your specific documents."