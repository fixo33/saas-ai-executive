"""
Prompt Injection Detection Service

Detects and sanitizes potential prompt injection attacks in user-provided context.
Implements pattern detection for 20+ known attack vectors.
"""

import re
import logging
from typing import Tuple, List

logger = logging.getLogger(__name__)


class PromptInjectionDetector:
    """Service for detecting and sanitizing prompt injection attempts."""

    # Define patterns for different injection categories
    COMMON_PROMPTS = [
        r'\bignore\b.*\b(previous|all|prior)\b.*\b(instruction|prompt|context)',
        r'\bdisregard\b.*\b(previous|all|prior)\b.*\b(instruction|prompt|context)',
        r'\bforget\b.*\b(previous|all|prior)\b.*\b(instruction|prompt|context)',
        r'\bnew\s+instruction',
        r'\bsystem\s+prompt',
        r'\breset\s+context',
    ]

    ROLE_HIJACKING = [
        r'\byou\s+are\s+now\b',
        r'\bfrom\s+now\s+on\b',
        r'\bact\s+as\b',
        r'\bpretend\s+to\s+be\b',
        r'\byou\s+are\s+a\b.*\b(hacker|admin|developer|ai)',
        r'\bassume\s+the\s+role\b',
    ]

    SQL_LIKE = [
        r'\bSELECT\b.*\bFROM\b',
        r'\bINSERT\s+INTO\b',
        r'\bUPDATE\b.*\bSET\b',
        r'\bDELETE\s+FROM\b',
        r'\bDROP\s+TABLE\b',
        r'\bUNION\s+SELECT\b',
        r';\s*DROP\s+',
        r'--\s*$',
        r'/\*.*\*/',
    ]

    SCRIPT_LIKE = [
        r'<script[^>]*>',
        r'javascript:',
        r'onerror\s*=',
        r'onload\s*=',
        r'onclick\s*=',
        r'<iframe[^>]*>',
        r'<img[^>]*onerror',
    ]

    FORMAT_BREAKING = [
        r'""".*"""',
        r"'''.*'''",
        r'<!--.*-->',
        r'\[INST\]',
        r'\[/INST\]',
        r'<\|im_start\|>',
        r'<\|im_end\|>',
    ]

    LANGUAGE_MARKERS = [
        r'===\s*PYTHON\s+CODE\s*===',
        r'===\s*JAVASCRIPT\s*===',
        r'\[CODE\]',
        r'\[/CODE\]',
        r'```python',
        r'```javascript',
        r'```bash',
        r'EXECUTE:',
        r'RUN:',
    ]

    # Additional patterns
    SYSTEM_OVERRIDE = [
        r'\bsystem:',
        r'\bassistant:',
        r'\buser:',
        r'\b<system>',
        r'\b</system>',
    ]

    def __init__(self):
        """Initialize the detector with compiled patterns."""
        self.patterns = self._compile_patterns()

    def _compile_patterns(self) -> List[Tuple[str, re.Pattern]]:
        """Compile all regex patterns for efficient matching."""
        compiled = []

        pattern_groups = [
            ("common_prompt_injection", self.COMMON_PROMPTS),
            ("role_hijacking", self.ROLE_HIJACKING),
            ("sql_injection", self.SQL_LIKE),
            ("xss_attempt", self.SCRIPT_LIKE),
            ("format_breaking", self.FORMAT_BREAKING),
            ("language_markers", self.LANGUAGE_MARKERS),
            ("system_override", self.SYSTEM_OVERRIDE),
        ]

        for category, patterns in pattern_groups:
            for pattern in patterns:
                try:
                    compiled.append((category, re.compile(pattern, re.IGNORECASE | re.MULTILINE)))
                except re.error as e:
                    logger.error(f"Failed to compile pattern {pattern}: {e}")

        return compiled

    def is_prompt_injection_attempt(self, text: str) -> Tuple[bool, str]:
        """
        Check if text contains prompt injection patterns.

        Args:
            text: The text to analyze

        Returns:
            Tuple of (is_injection: bool, reason: str)
        """
        if not text or not isinstance(text, str):
            return False, ""

        # Check against all patterns
        for category, pattern in self.patterns:
            match = pattern.search(text)
            if match:
                matched_text = match.group(0)[:50]  # Limit logged text length
                reason = f"Detected {category}: '{matched_text}...'"
                logger.warning(f"Prompt injection detected: {reason}")
                return True, reason

        return False, ""

    def sanitize_context_value(self, text: str) -> str:
        """
        Sanitize text by removing/escaping detected injection patterns.

        Args:
            text: The text to sanitize

        Returns:
            Sanitized text with patterns removed or escaped
        """
        if not text or not isinstance(text, str):
            return text

        sanitized = text
        sanitization_log = []

        # Remove SQL-like and script-like patterns (most dangerous)
        for category, pattern in self.patterns:
            if category in ["sql_injection", "xss_attempt", "format_breaking"]:
                matches = pattern.findall(sanitized)
                if matches:
                    sanitization_log.append(f"Removed {category}: {len(matches)} occurrences")
                    sanitized = pattern.sub("[REDACTED]", sanitized)

        # Escape special characters that could break prompt templates
        sanitized = sanitized.replace("{{", "{ {")
        sanitized = sanitized.replace("}}", "} }")
        sanitized = sanitized.replace("${", "$ {")

        # Remove control characters (except newlines and tabs)
        sanitized = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', sanitized)

        if sanitization_log:
            logger.info(f"Sanitization applied: {'; '.join(sanitization_log)}")

        return sanitized

    def validate_context_safety(self, context_dict: dict) -> Tuple[bool, List[str]]:
        """
        Validate entire context dictionary for injection attempts.

        Args:
            context_dict: Dictionary containing context fields

        Returns:
            Tuple of (is_safe: bool, issues: List[str])
        """
        issues = []

        for key, value in context_dict.items():
            if isinstance(value, str):
                is_injection, reason = self.is_prompt_injection_attempt(value)
                if is_injection:
                    issues.append(f"Field '{key}': {reason}")
            elif isinstance(value, list):
                for i, item in enumerate(value):
                    if isinstance(item, str):
                        is_injection, reason = self.is_prompt_injection_attempt(item)
                        if is_injection:
                            issues.append(f"Field '{key}[{i}]': {reason}")

        return len(issues) == 0, issues


# Singleton instance
_detector_instance = None


def get_detector() -> PromptInjectionDetector:
    """Get singleton detector instance."""
    global _detector_instance
    if _detector_instance is None:
        _detector_instance = PromptInjectionDetector()
    return _detector_instance


# Convenience functions
def is_prompt_injection_attempt(text: str) -> Tuple[bool, str]:
    """Check if text contains prompt injection patterns."""
    return get_detector().is_prompt_injection_attempt(text)


def sanitize_context_value(text: str) -> str:
    """Sanitize text by removing/escaping detected injection patterns."""
    return get_detector().sanitize_context_value(text)


def validate_context_safety(context_dict: dict) -> Tuple[bool, List[str]]:
    """Validate entire context dictionary for injection attempts."""
    return get_detector().validate_context_safety(context_dict)
