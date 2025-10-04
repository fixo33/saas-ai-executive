#!/usr/bin/env node

/**
 * Generate a cryptographically secure JWT secret
 *
 * Usage: node scripts/generate-jwt-secret.js
 *
 * This generates a 64-character hex string (32 bytes = 256 bits)
 * which meets the minimum security requirement for JWT signing.
 */

const crypto = require('crypto');

// Generate cryptographically secure random string (64 hex chars = 32 bytes = 256 bits)
const secret = crypto.randomBytes(32).toString('hex');

console.log('\n🔐 Generated JWT Secret:\n');
console.log(secret);
console.log('\nAdd this to your .env file as:');
console.log(`JWT_SECRET=${secret}\n`);
console.log('⚠️  SECURITY WARNING:');
console.log('   - Keep this secret secure and never commit it to version control!');
console.log('   - Use different secrets for development vs production');
console.log('   - Rotate secrets every 90 days in production\n');
