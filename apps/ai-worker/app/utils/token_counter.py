"""
Token Counter Utility

Provides functions to count tokens in text using tiktoken for accurate
token usage tracking and budget management.
"""

import logging
from typing import Optional
from app.models.company_context import CompanyContext

logger = logging.getLogger(__name__)

try:
    import tiktoken
    TIKTOKEN_AVAILABLE = True
except ImportError:
    TIKTOKEN_AVAILABLE = False
    logger.warning("tiktoken not installed, token counting will be disabled")


def _get_encoding():
    """
    Get the tiktoken encoding for GPT-4.

    Returns:
        Encoding object or None if tiktoken is not available
    """
    if not TIKTOKEN_AVAILABLE:
        return None

    try:
        # Use cl100k_base encoding which is used by GPT-4
        return tiktoken.get_encoding("cl100k_base")
    except Exception as e:
        logger.error(f"Failed to get tiktoken encoding: {str(e)}")
        return None


def count_tokens(text: str) -> int:
    """
    Count the number of tokens in a text string.

    Uses tiktoken with the cl100k_base encoding (GPT-4 compatible).
    Falls back to approximate counting if tiktoken is not available.

    Args:
        text: Text to count tokens for

    Returns:
        Approximate token count (positive integer)
    """
    if not isinstance(text, str):
        text = str(text)

    # Try using tiktoken if available
    if TIKTOKEN_AVAILABLE:
        try:
            encoding = _get_encoding()
            if encoding:
                tokens = encoding.encode(text)
                token_count = len(tokens)
                logger.debug(f"Counted {token_count} tokens using tiktoken")
                return token_count
        except Exception as e:
            logger.warning(f"Failed to count tokens with tiktoken: {str(e)}")

    # Fallback: approximate using word count (roughly 1.3 tokens per word)
    approximate_tokens = max(1, int(len(text.split()) * 1.3))
    logger.debug(f"Using approximate token count: {approximate_tokens} tokens")
    return approximate_tokens


def count_context_tokens(context: Optional[CompanyContext]) -> int:
    """
    Count the number of tokens in a company context.

    Args:
        context: CompanyContext object to count tokens for

    Returns:
        Number of tokens in the context (0 if context is None)
    """
    if context is None:
        return 0

    # Build a string representation of the context
    context_str = f"""
## CONTEXTO EMPRESARIAL
- Descripción: {context.description}
- Industria: {context.industry}
- Tamaño: {context.company_size} empleados
- Productos: {', '.join(context.main_products)}
- Clientes objetivo: {context.target_customers}
- Modelo de negocio: {context.business_model}
"""

    # Add optional fields if present
    if context.strategic_goals:
        context_str += f"- Objetivos estratégicos: {', '.join(context.strategic_goals)}\n"

    if context.cultural_values:
        context_str += f"- Valores culturales: {', '.join(context.cultural_values)}\n"

    if context.technical_constraints:
        context_str += f"- Restricciones técnicas: {context.technical_constraints}\n"

    if context.preferred_tone:
        context_str += f"- Tono preferido: {context.preferred_tone}\n"

    # Count tokens
    token_count = count_tokens(context_str)

    logger.info(
        f"Counted {token_count} tokens in company context",
        extra={
            "context_fields": {
                "has_goals": bool(context.strategic_goals),
                "has_values": bool(context.cultural_values),
                "has_constraints": bool(context.technical_constraints),
                "has_tone": bool(context.preferred_tone)
            }
        }
    )

    return token_count


def estimate_prompt_tokens(
    context: str,
    query: str,
    company_context: Optional[CompanyContext] = None
) -> dict:
    """
    Estimate total tokens for a complete prompt.

    Includes:
    - System message tokens
    - Company context tokens (if provided)
    - Document context tokens
    - Query tokens

    Args:
        context: Formatted document context string
        query: User query string
        company_context: Optional company context

    Returns:
        Dict with breakdown:
        {
            'system_tokens': int,
            'context_tokens': int,
            'query_tokens': int,
            'company_context_tokens': int,
            'total_tokens': int
        }
    """
    # Estimate system prompt tokens (rough estimate based on prompt templates)
    system_prompt_base = 150  # Base system message
    system_tokens = system_prompt_base

    # Count document context tokens
    context_tokens = count_tokens(context)

    # Count query tokens
    query_tokens = count_tokens(query)

    # Count company context tokens
    company_context_tokens = count_context_tokens(company_context) if company_context else 0

    # Calculate total
    total_tokens = system_tokens + context_tokens + query_tokens + company_context_tokens

    logger.info(
        "Estimated prompt token usage",
        extra={
            "system_tokens": system_tokens,
            "context_tokens": context_tokens,
            "query_tokens": query_tokens,
            "company_context_tokens": company_context_tokens,
            "total_tokens": total_tokens
        }
    )

    return {
        'system_tokens': system_tokens,
        'context_tokens': context_tokens,
        'query_tokens': query_tokens,
        'company_context_tokens': company_context_tokens,
        'total_tokens': total_tokens
    }
