"""
Embedding Service for OpenAI API

This service handles generating vector embeddings for text chunks using OpenAI's
text-embedding-3-large model. It processes texts in batches to optimize API usage
and includes proper error handling and retry logic.
"""

import logging
from typing import List
import openai
from openai import AsyncOpenAI
from tenacity import retry, stop_after_attempt, wait_exponential
from app.config import OPENAI_API_KEY

# Configure logging
logger = logging.getLogger(__name__)


class EmbeddingService:
    """Async service for generating embeddings using OpenAI API"""

    # Process 15 chunks per API call (balance between efficiency and rate limits)
    BATCH_SIZE = 15

    def __init__(self, api_key: str):
        """
        Initialize EmbeddingService with OpenAI API key

        Args:
            api_key: OpenAI API key for authentication
        """
        if not api_key:
            raise ValueError("OpenAI API key is required")

        self.client = AsyncOpenAI(api_key=api_key)
        logger.info("EmbeddingService initialized with async OpenAI client")

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10)
    )
    async def _generate_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for a batch of texts with retry logic

        Args:
            texts: List of text strings to generate embeddings for

        Returns:
            List of embedding vectors (each 3072 dimensions)

        Raises:
            openai.OpenAIError: If API call fails after retries
        """
        try:
            response = await self.client.embeddings.create(
                model="text-embedding-3-large",
                input=texts
            )

            embeddings = [item.embedding for item in response.data]
            logger.info(f"Generated {len(embeddings)} embeddings, each with {len(embeddings[0])} dimensions")

            return embeddings

        except openai.RateLimitError as e:
            logger.warning(f"Rate limit hit for batch of {len(texts)} texts: {e}")
            raise
        except openai.AuthenticationError as e:
            logger.error(f"Authentication failed for OpenAI API: {e}")
            raise
        except openai.OpenAIError as e:
            logger.error(f"OpenAI API error for batch of {len(texts)} texts: {e}")
            raise

    async def generate_embeddings(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for texts in batches

        Args:
            texts: List of text strings to generate embeddings for

        Returns:
            List of embedding vectors (each 3072 dimensions)

        Raises:
            ValueError: If texts list is empty
            openai.OpenAIError: If API call fails after retries
        """
        if not texts:
            raise ValueError("Texts list cannot be empty")

        logger.info(f"Generating embeddings for {len(texts)} texts in batches of {self.BATCH_SIZE}")

        all_embeddings = []

        # Process texts in batches
        for i in range(0, len(texts), self.BATCH_SIZE):
            batch = texts[i:i + self.BATCH_SIZE]
            batch_num = (i // self.BATCH_SIZE) + 1
            total_batches = (len(texts) + self.BATCH_SIZE - 1) // self.BATCH_SIZE

            logger.info(f"Processing batch {batch_num}/{total_batches} with {len(batch)} texts")

            try:
                batch_embeddings = await self._generate_embeddings_batch(batch)
                all_embeddings.extend(batch_embeddings)

                logger.info(f"Completed batch {batch_num}/{total_batches}")

            except openai.OpenAIError as e:
                logger.error(f"Failed to generate embeddings for batch {batch_num}/{total_batches}: {e}")
                raise

        logger.info(f"Successfully generated {len(all_embeddings)} embeddings total")

        # Verify all embeddings have correct dimensions (3072 for text-embedding-3-large)
        if all_embeddings and len(all_embeddings[0]) != 3072:
            raise ValueError(f"Expected 3072 dimensions, got {len(all_embeddings[0])}")

        return all_embeddings

    async def generate_embedding(self, text: str) -> List[float]:
        """
        Generate embedding for a single text

        Args:
            text: Text string to generate embedding for

        Returns:
            Embedding vector (3072 dimensions)

        Raises:
            ValueError: If text is empty
            openai.OpenAIError: If API call fails after retries
        """
        if not text or not text.strip():
            raise ValueError("Text cannot be empty")

        logger.info(f"Generating embedding for single text (length: {len(text)})")

        embeddings = await self.generate_embeddings([text])

        if embeddings:
            logger.info(f"Successfully generated embedding for single text")
            return embeddings[0]
        else:
            raise ValueError("No embedding generated for text")