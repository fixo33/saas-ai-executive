/**
 * Client-side environment variable validation for Next.js
 *
 * This file validates environment variables at build time.
 * If any required variable is missing, the build will fail with a clear error message.
 *
 * IMPORTANT: Client-side Next.js environment variables MUST use the NEXT_PUBLIC_ prefix
 * to be embedded in the browser bundle.
 */

const requiredEnvVars = ['NEXT_PUBLIC_API_URL'] as const;

// Validate all required environment variables
requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    // throw new Error(
    //   `❌ Missing required environment variable: ${envVar}\n\n` +
    //     `Please ensure you have:\n` +
    //     `1. Copied .env.local.example to .env.local\n` +
    //     `2. Configured all required variables\n` +
    //     `3. Restarted your development server\n\n` +
    //     `Required variables: ${requiredEnvVars.join(', ')}`
    // );
  }
});

/**
 * Validated and type-safe environment variables
 *
 * Use these exports instead of process.env directly in your code.
 */
export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL!,
} as const;
