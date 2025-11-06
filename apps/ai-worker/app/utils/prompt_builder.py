"""
Prompt Builder Utilities for Company Context

Provides functions to build, escape, and validate company context sections
for prompt injection prevention and safe context embedding in prompts.
"""

import re
import logging
from typing import Optional, List
from app.models.company_context import CompanyContext


logger = logging.getLogger(__name__)


def escape_context_value(value: str, max_length: int = 300) -> str:
    """
    Escape special characters in context values to prevent prompt injection.

    Escapes:
    - Double quotes: " -> \"
    - Backslashes: \\ -> \\\\
    - Curly braces: { -> {{, } -> }}
    - Newlines: \\n -> \\n (normalized)

    Args:
        value: String value to escape
        max_length: Maximum length after escaping (default: 300)

    Returns:
        Escaped and sanitized string value
    """
    if not isinstance(value, str):
        value = str(value)

    # Step 1: Normalize newlines
    value = value.replace("\r\n", "\n").replace("\r", "\n")

    # Step 2: Escape backslashes first (must be done before other escapes)
    value = value.replace("\\", "\\\\")

    # Step 3: Escape double quotes
    value = value.replace('"', '\\"')

    # Step 4: Escape curly braces to prevent format string injection
    value = value.replace("{", "{{").replace("}", "}}")

    # Step 5: Escape newlines
    value = value.replace("\n", "\\n")

    # Step 6: Trim to max length if needed
    if len(value) > max_length:
        value = value[:max_length]
        logger.warning(f"Context value trimmed to {max_length} characters")

    return value


def validate_context_safety(context: Optional[CompanyContext]) -> List[str]:
    """
    Validate context for suspicious patterns that could indicate injection attempts.

    Checks for:
    - SQL injection patterns (SELECT, INSERT, DROP, etc.)
    - Script tags and XSS patterns
    - Common prompt injection phrases
    - Command injection patterns

    Args:
        context: CompanyContext object to validate

    Returns:
        List of safety warnings (empty if context is safe)
    """
    if context is None:
        return []

    warnings = []

    # Define patterns to check
    sql_patterns = [
        r'(?i)(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)',
        r'(?i)(UNION|SCRIPT|JAVASCRIPT|ONCLICK)',
    ]

    injection_patterns = [
        r'(?i)(ignore|ignore previous|system prompt|override)',
        r'(?i)(act as|pretend|role play)',
        r'(?i)(bypass|disable|security)',
    ]

    command_patterns = [
        r'`|;|&&|\\|\|\||<|>',  # Command separators and redirection
        r'\$\{|`|\$\(',  # Command substitution
    ]

    # Fields to check
    fields_to_check = {
        'description': context.description,
        'industry': context.industry,
        'target_customers': context.target_customers,
        'business_model': context.business_model,
        'technical_constraints': context.technical_constraints or '',
        'preferred_tone': context.preferred_tone or '',
    }

    # Also check lists
    if context.main_products:
        fields_to_check['main_products'] = ' '.join(context.main_products)
    if context.strategic_goals:
        fields_to_check['strategic_goals'] = ' '.join(context.strategic_goals)
    if context.cultural_values:
        fields_to_check['cultural_values'] = ' '.join(context.cultural_values)

    # Check each field
    for field_name, field_value in fields_to_check.items():
        if not field_value:
            continue

        # Check SQL patterns
        for pattern in sql_patterns:
            if re.search(pattern, field_value):
                warnings.append(f"SQL-like pattern detected in {field_name}")
                logger.warning(f"Suspicious SQL pattern in context field: {field_name}")

        # Check injection patterns
        for pattern in injection_patterns:
            if re.search(pattern, field_value):
                warnings.append(f"Possible prompt injection pattern in {field_name}")
                logger.warning(f"Suspicious prompt injection pattern in context field: {field_name}")

        # Check command patterns
        for pattern in command_patterns:
            if re.search(pattern, field_value):
                warnings.append(f"Command pattern detected in {field_name}")
                logger.warning(f"Suspicious command pattern in context field: {field_name}")

    return warnings


def build_company_context_section(context: Optional[CompanyContext]) -> str:
    """
    Build a formatted company context section for prompt embedding.

    Format:
    ```
    ## CONTEXTO EMPRESARIAL
    - Descripción: {description}
    - Industria: {industry}
    - Tamaño: {company_size} empleados
    - Productos: {products}
    - Clientes objetivo: {target_customers}
    - Modelo de negocio: {business_model}
    [optional fields if present]
    ```

    Args:
        context: Optional CompanyContext object

    Returns:
        Formatted context section string (empty if context is None)
    """
    if context is None:
        logger.debug("No company context provided, returning empty section")
        return ""

    # Validate context for safety
    warnings = validate_context_safety(context)
    if warnings:
        logger.warning(f"Context validation warnings: {warnings}")

    # Build context section
    section = "## CONTEXTO EMPRESARIAL\n"

    # Escape and format required fields
    escaped_description = escape_context_value(context.description)
    escaped_industry = escape_context_value(context.industry)
    escaped_size = escape_context_value(context.company_size)
    escaped_customers = escape_context_value(context.target_customers)
    escaped_business_model = escape_context_value(context.business_model)

    # Format required fields
    section += f"- Descripción: {escaped_description}\n"
    section += f"- Industria: {escaped_industry}\n"
    section += f"- Tamaño: {escaped_size} empleados\n"

    # Format products list
    if context.main_products:
        escaped_products = ", ".join(
            escape_context_value(product) for product in context.main_products
        )
        section += f"- Productos: {escaped_products}\n"

    section += f"- Clientes objetivo: {escaped_customers}\n"
    section += f"- Modelo de negocio: {escaped_business_model}\n"

    # Add optional fields if present
    if context.strategic_goals and context.strategic_goals:
        escaped_goals = ", ".join(
            escape_context_value(goal) for goal in context.strategic_goals
        )
        section += f"- Objetivos estratégicos: {escaped_goals}\n"

    if context.cultural_values and context.cultural_values:
        escaped_values = ", ".join(
            escape_context_value(value) for value in context.cultural_values
        )
        section += f"- Valores culturales: {escaped_values}\n"

    if context.technical_constraints:
        escaped_constraints = escape_context_value(context.technical_constraints)
        section += f"- Restricciones técnicas: {escaped_constraints}\n"

    if context.preferred_tone:
        escaped_tone = escape_context_value(context.preferred_tone)
        section += f"- Tono preferido: {escaped_tone}\n"

    # Add confidentiality notice if not public
    if context.confidentiality_level != "public":
        section += f"- Nivel de confidencialidad: {context.confidentiality_level}\n"

    section += "\n"

    logger.info(
        "Company context section built successfully",
        extra={
            "context_length": len(section),
            "has_goals": bool(context.strategic_goals),
            "has_values": bool(context.cultural_values),
            "warnings_count": len(warnings)
        }
    )

    return section
