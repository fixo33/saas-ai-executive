"""
Environment configuration for Python AI Worker

This module loads and validates environment variables at startup.
If any required variable is missing, the application will fail to start
with a clear error message.
"""

import os
from dotenv import load_dotenv
from typing import Optional

# Load environment variables from .env file
load_dotenv()


class Config:
    """Application configuration from environment variables"""

    def __init__(self):
        """Initialize configuration by loading from environment variables"""
        # Database
        self.DATABASE_URL: Optional[str] = os.getenv('DATABASE_URL')

        # OpenAI
        self.OPENAI_API_KEY: Optional[str] = os.getenv('OPENAI_API_KEY')

        # Server
        self.PORT: int = int(os.getenv('PORT', '8000'))

        # CORS - Frontend URL for security
        self.FRONTEND_URL: str = os.getenv('FRONTEND_URL', 'http://localhost:3000')

        # LLM Settings
        self.LLM_MODEL: str = os.getenv('LLM_MODEL', 'gpt-4o')
        self.LLM_TEMPERATURE: float = float(os.getenv('LLM_TEMPERATURE', '0.7'))
        self.LLM_MAX_TOKENS: int = int(os.getenv('LLM_MAX_TOKENS', '2000'))
        self.LLM_TIMEOUT: int = int(os.getenv('LLM_TIMEOUT', '30'))
        self.LLM_MAX_RETRIES: int = int(os.getenv('LLM_MAX_RETRIES', '3'))

        # RAG Settings
        self._raw_similarity_threshold = os.getenv('SIMILARITY_THRESHOLD', '0.3')
        try:
            self.SIMILARITY_THRESHOLD: float = float(self._raw_similarity_threshold)
        except (ValueError, TypeError):
            # If invalid value, set default but preserve raw value for error reporting
            self.SIMILARITY_THRESHOLD: float = 0.3

        # Adaptive Threshold Settings
        self._raw_similarity_threshold_max = os.getenv('SIMILARITY_THRESHOLD_MAX', '0.7')
        try:
            self.SIMILARITY_THRESHOLD_MAX: float = float(self._raw_similarity_threshold_max)
        except (ValueError, TypeError):
            self.SIMILARITY_THRESHOLD_MAX: float = 0.7

        self._raw_similarity_threshold_min = os.getenv('SIMILARITY_THRESHOLD_MIN', '0.2')
        try:
            self.SIMILARITY_THRESHOLD_MIN: float = float(self._raw_similarity_threshold_min)
        except (ValueError, TypeError):
            self.SIMILARITY_THRESHOLD_MIN: float = 0.2

    def validate(self) -> None:
        """
        Validate required environment variables

        Raises:
            ValueError: If any required environment variable is missing or invalid
        """
        required_vars = {
            'DATABASE_URL': self.DATABASE_URL,
            'OPENAI_API_KEY': self.OPENAI_API_KEY,
        }

        missing_vars = [var for var, value in required_vars.items() if not value]

        if missing_vars:
            raise ValueError(
                f"\n\nMissing required environment variables: {', '.join(missing_vars)}\n\n"
                f"Please ensure you have:\n"
                f"1. Copied .env.example to .env in apps/ai-worker/\n"
                f"2. Configured all required variables\n"
                f"3. Restarted your service\n\n"
                f"Required variables: {', '.join(required_vars.keys())}\n"
            )

        # Validate similarity threshold is within valid range
        # Check if the original value was invalid (non-numeric)
        if hasattr(self, '_raw_similarity_threshold'):
            try:
                float(self._raw_similarity_threshold)
            except (ValueError, TypeError):
                raise ValueError(
                    f"\n\nInvalid SIMILARITY_THRESHOLD value: {self._raw_similarity_threshold}\n\n"
                    f"SIMILARITY_THRESHOLD must be a number between 0.0 and 1.0\n"
                    f"Current value: {self._raw_similarity_threshold}\n"
                    f"Please update your .env file with a valid threshold value (default: 0.7)\n"
                )

        # Check range validity
        if not 0.0 <= self.SIMILARITY_THRESHOLD <= 1.0:
            raise ValueError(
                f"\n\nInvalid SIMILARITY_THRESHOLD value: {self._raw_similarity_threshold}\n\n"
                f"SIMILARITY_THRESHOLD must be between 0.0 and 1.0\n"
                f"Current value: {self._raw_similarity_threshold}\n"
                f"Please update your .env file with a valid threshold value (default: 0.3)\n"
            )

        # Validate SIMILARITY_THRESHOLD_MAX
        if hasattr(self, '_raw_similarity_threshold_max'):
            try:
                float(self._raw_similarity_threshold_max)
            except (ValueError, TypeError):
                raise ValueError(
                    f"\n\nInvalid SIMILARITY_THRESHOLD_MAX value: {self._raw_similarity_threshold_max}\n\n"
                    f"SIMILARITY_THRESHOLD_MAX must be a number between 0.0 and 1.0\n"
                    f"Current value: {self._raw_similarity_threshold_max}\n"
                    f"Please update your .env file with a valid threshold value (default: 0.7)\n"
                )

        if not 0.0 <= self.SIMILARITY_THRESHOLD_MAX <= 1.0:
            raise ValueError(
                f"\n\nInvalid SIMILARITY_THRESHOLD_MAX value: {self._raw_similarity_threshold_max}\n\n"
                f"SIMILARITY_THRESHOLD_MAX must be between 0.0 and 1.0\n"
                f"Current value: {self._raw_similarity_threshold_max}\n"
                f"Please update your .env file with a valid threshold value (default: 0.7)\n"
            )

        # Validate SIMILARITY_THRESHOLD_MIN
        if hasattr(self, '_raw_similarity_threshold_min'):
            try:
                float(self._raw_similarity_threshold_min)
            except (ValueError, TypeError):
                raise ValueError(
                    f"\n\nInvalid SIMILARITY_THRESHOLD_MIN value: {self._raw_similarity_threshold_min}\n\n"
                    f"SIMILARITY_THRESHOLD_MIN must be a number between 0.0 and 1.0\n"
                    f"Current value: {self._raw_similarity_threshold_min}\n"
                    f"Please update your .env file with a valid threshold value (default: 0.2)\n"
                )

        if not 0.0 <= self.SIMILARITY_THRESHOLD_MIN <= 1.0:
            raise ValueError(
                f"\n\nInvalid SIMILARITY_THRESHOLD_MIN value: {self._raw_similarity_threshold_min}\n\n"
                f"SIMILARITY_THRESHOLD_MIN must be between 0.0 and 1.0\n"
                f"Current value: {self._raw_similarity_threshold_min}\n"
                f"Please update your .env file with a valid threshold value (default: 0.2)\n"
            )

        # Validate logical relationship: MIN <= THRESHOLD <= MAX
        if self.SIMILARITY_THRESHOLD_MIN > self.SIMILARITY_THRESHOLD_MAX:
            raise ValueError(
                f"\n\nInvalid threshold configuration:\n"
                f"SIMILARITY_THRESHOLD_MIN ({self.SIMILARITY_THRESHOLD_MIN}) cannot be greater than "
                f"SIMILARITY_THRESHOLD_MAX ({self.SIMILARITY_THRESHOLD_MAX})\n\n"
                f"Please update your .env file with valid threshold values\n"
            )

        if not (self.SIMILARITY_THRESHOLD_MIN <= self.SIMILARITY_THRESHOLD <= self.SIMILARITY_THRESHOLD_MAX):
            raise ValueError(
                f"\n\nInvalid threshold configuration:\n"
                f"SIMILARITY_THRESHOLD ({self.SIMILARITY_THRESHOLD}) must be between "
                f"MIN ({self.SIMILARITY_THRESHOLD_MIN}) and MAX ({self.SIMILARITY_THRESHOLD_MAX})\n\n"
                f"Please update your .env file with valid threshold values\n"
            )


# Create singleton config instance
config = Config()

# Validate on import
config.validate()

# Legacy exports for backwards compatibility
DATABASE_URL = config.DATABASE_URL
OPENAI_API_KEY = config.OPENAI_API_KEY
PORT = config.PORT
FRONTEND_URL = config.FRONTEND_URL
