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

    # Database
    DATABASE_URL: Optional[str] = os.getenv('DATABASE_URL')

    # OpenAI
    OPENAI_API_KEY: Optional[str] = os.getenv('OPENAI_API_KEY')

    # Server
    PORT: int = int(os.getenv('PORT', '8000'))

    # CORS - Frontend URL for security
    FRONTEND_URL: str = os.getenv('FRONTEND_URL', 'http://localhost:3000')

    # LLM Settings
    LLM_MODEL: str = os.getenv('LLM_MODEL', 'gpt-5')
    LLM_TEMPERATURE: float = float(os.getenv('LLM_TEMPERATURE', '0.7'))
    LLM_MAX_TOKENS: int = int(os.getenv('LLM_MAX_TOKENS', '2000'))
    LLM_TIMEOUT: int = int(os.getenv('LLM_TIMEOUT', '30'))
    LLM_MAX_RETRIES: int = int(os.getenv('LLM_MAX_RETRIES', '3'))

    @classmethod
    def validate(cls) -> None:
        """
        Validate required environment variables

        Raises:
            ValueError: If any required environment variable is missing
        """
        required_vars = {
            'DATABASE_URL': cls.DATABASE_URL,
            'OPENAI_API_KEY': cls.OPENAI_API_KEY,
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


# Create singleton config instance
config = Config()

# Validate on import
config.validate()

# Legacy exports for backwards compatibility
DATABASE_URL = config.DATABASE_URL
OPENAI_API_KEY = config.OPENAI_API_KEY
PORT = config.PORT
FRONTEND_URL = config.FRONTEND_URL
