import Joi from 'joi';

/**
 * Environment variable validation schema using Joi
 *
 * This schema validates all required environment variables at application startup.
 * If any required variable is missing or invalid, the application will fail to start
 * with a clear error message listing the validation failures.
 */
export const envValidationSchema = Joi.object({
  // Database
  DATABASE_URL: Joi.string()
    .required()
    .description('PostgreSQL connection string with pgvector extension'),

  // Authentication
  JWT_SECRET: Joi.string()
    .min(32)
    .required()
    .description('JWT signing secret (minimum 32 characters for security)'),

  // OpenAI
  OPENAI_API_KEY: Joi.string()
    .required()
    .description('OpenAI API key for embeddings and LLM calls'),

  // AI Worker
  AI_WORKER_URL: Joi.string()
    .uri()
    .default('http://localhost:8000')
    .description('Python AI worker service URL'),

  // Server
  PORT: Joi.number().port().default(3001).description('API server port'),

  // Node Environment
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development')
    .description('Node.js environment'),

  // Subscription Configuration
  TRIAL_DURATION_DAYS: Joi.number()
    .integer()
    .min(1)
    .default(7)
    .description('Trial period duration in days'),

  // Admin Configuration
  ADMIN_API_KEY: Joi.string()
    .min(32)
    .optional()
    .description(
      'Admin API key for subscription management endpoints - minimum 32 characters',
    ),
});
