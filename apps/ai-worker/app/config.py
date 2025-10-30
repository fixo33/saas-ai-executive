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
        self._raw_similarity_threshold = os.getenv('SIMILARITY_THRESHOLD', '0.7')
        try:
            self.SIMILARITY_THRESHOLD: float = float(self._raw_similarity_threshold)
        except (ValueError, TypeError):
            # If invalid value, set default but preserve raw value for error reporting
            self.SIMILARITY_THRESHOLD: float = 0.7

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
                f"Please update your .env file with a valid threshold value (default: 0.7)\n"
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
