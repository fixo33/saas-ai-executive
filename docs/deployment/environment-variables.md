# Production Environment Variables Setup Guide

This guide explains how to configure environment variables for production deployment across all services.

⚠️ **CRITICAL SECURITY RULES:**
- NEVER commit actual production secrets to version control
- Use different secrets for development vs production
- Rotate JWT_SECRET every 90 days in production
- Use secrets management service (AWS Secrets Manager, etc.) for production

---

## Environment Variables by Service

### Next.js Frontend (Vercel)

**Required Variables:**
- `NEXT_PUBLIC_API_URL` - Production API URL (e.g., `https://api.yourdomain.com/v1`)

**Vercel Setup:**

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add the following variable:

| Key | Value | Environment |
|-----|-------|-------------|
| `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com/v1` | Production |

**Important Notes:**
- Client-side Next.js variables MUST use `NEXT_PUBLIC_` prefix
- The value will be embedded in the browser bundle at build time
- Redeploy after changing environment variables

---

### NestJS Backend (AWS ECS/Fargate)

**Required Variables:**
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - JWT signing secret (32+ characters)
- `OPENAI_API_KEY` - OpenAI API key
- `AI_WORKER_URL` - Python AI worker URL
- `PORT` - Server port (default: 3001)
- `NODE_ENV` - `production`

#### Option 1: AWS ECS Task Definition (Environment Variables)

```json
{
  "containerDefinitions": [
    {
      "name": "nestjs-api",
      "environment": [
        {
          "name": "PORT",
          "value": "3001"
        },
        {
          "name": "NODE_ENV",
          "value": "production"
        },
        {
          "name": "AI_WORKER_URL",
          "value": "http://ai-worker:8000"
        }
      ],
      "secrets": [
        {
          "name": "DATABASE_URL",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/database-url"
        },
        {
          "name": "JWT_SECRET",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/jwt-secret"
        },
        {
          "name": "OPENAI_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/openai-api-key"
        }
      ]
    }
  ]
}
```

#### Option 2: AWS Secrets Manager (Recommended for Production)

**Store secrets in AWS Secrets Manager:**

```bash
# Store DATABASE_URL
aws secretsmanager create-secret \
  --name prod/database-url \
  --secret-string "postgresql://user:password@rds-endpoint:5432/database"

# Store JWT_SECRET (generate first with: node scripts/generate-jwt-secret.js)
aws secretsmanager create-secret \
  --name prod/jwt-secret \
  --secret-string "<your-generated-secret>"

# Store OPENAI_API_KEY
aws secretsmanager create-secret \
  --name prod/openai-api-key \
  --secret-string "sk-proj-your-api-key"
```

**Grant ECS Task Role permissions:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue"
      ],
      "Resource": [
        "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/*"
      ]
    }
  ]
}
```

---

### Python AI Worker (AWS ECS/Fargate)

**Required Variables:**
- `DATABASE_URL` - PostgreSQL connection string (same as NestJS)
- `OPENAI_API_KEY` - OpenAI API key (same as NestJS)
- `PORT` - Server port (default: 8000)

#### AWS ECS Task Definition

```json
{
  "containerDefinitions": [
    {
      "name": "ai-worker",
      "environment": [
        {
          "name": "PORT",
          "value": "8000"
        }
      ],
      "secrets": [
        {
          "name": "DATABASE_URL",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/database-url"
        },
        {
          "name": "OPENAI_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/openai-api-key"
        }
      ]
    }
  ]
}
```

---

## Production Deployment Checklist

### Pre-Deployment

- [ ] Generate production JWT_SECRET using `node scripts/generate-jwt-secret.js`
- [ ] Store JWT_SECRET in AWS Secrets Manager
- [ ] Store DATABASE_URL in AWS Secrets Manager
- [ ] Store OPENAI_API_KEY in AWS Secrets Manager
- [ ] Verify all secrets are correctly configured
- [ ] Update Vercel environment variables with production API URL

### Deployment

- [ ] Deploy Next.js to Vercel (automatic via Git push)
- [ ] Deploy NestJS to AWS ECS with secrets configured
- [ ] Deploy Python AI Worker to AWS ECS with secrets configured
- [ ] Verify health check endpoints respond correctly

### Post-Deployment Validation

- [ ] Test Next.js frontend loads correctly
- [ ] Test NestJS API responds to health check
- [ ] Test Python AI Worker responds to health check
- [ ] Test user registration flow end-to-end
- [ ] Test JWT authentication works correctly
- [ ] Verify database connections are working
- [ ] Check CloudWatch logs for any errors

---

## Environment-Specific Configurations

### Development

```bash
# Local development with Docker PostgreSQL
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas_ai_executive
AI_WORKER_URL=http://localhost:8000
NEXT_PUBLIC_API_URL=http://localhost:3001/v1
```

### Staging

```bash
# Staging environment with RDS
DATABASE_URL=postgresql://user:password@staging-rds.amazonaws.com:5432/staging_db
AI_WORKER_URL=https://staging-ai-worker.yourdomain.com
NEXT_PUBLIC_API_URL=https://staging-api.yourdomain.com/v1
```

### Production

```bash
# Production environment with RDS and AWS Secrets Manager
# All secrets stored in AWS Secrets Manager
AI_WORKER_URL=https://ai-worker.yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/v1
```

---

## Security Best Practices

### JWT Secret Management

- **Generation**: Use cryptographically secure random strings (32+ bytes)
- **Storage**: Store in secrets management service (AWS Secrets Manager, HashiCorp Vault)
- **Rotation**: Rotate every 90 days in production
- **Separation**: Use different secrets for dev, staging, and production
- **Access Control**: Restrict access to secrets using IAM policies

### Database Credentials

- **RDS Secrets**: Use AWS RDS automated secret rotation
- **Connection Strings**: Never log or expose DATABASE_URL in application logs
- **SSL/TLS**: Always use SSL for production database connections
- **Least Privilege**: Grant only necessary database permissions

### API Keys (OpenAI)

- **Key Rotation**: Rotate OpenAI API keys periodically
- **Usage Monitoring**: Monitor API usage for anomalies
- **Rate Limiting**: Implement rate limiting to prevent abuse
- **Cost Alerts**: Set up billing alerts for unexpected usage

### Next.js Environment Variables

- **Public vs Private**: Only use `NEXT_PUBLIC_` prefix for truly public values
- **Server-Side**: Keep sensitive values server-side only (no `NEXT_PUBLIC_` prefix)
- **Build-time**: Remember that `NEXT_PUBLIC_` vars are embedded at build time

---

## Troubleshooting

### Missing Environment Variables

**Symptom**: Application fails to start with validation error

**Solution**:
1. Check ECS task definition has all required variables
2. Verify AWS Secrets Manager ARNs are correct
3. Ensure ECS task role has permission to read secrets
4. Check CloudWatch logs for specific missing variable names

### Database Connection Failures

**Symptom**: `Error: connect ETIMEDOUT` or `connection refused`

**Solution**:
1. Verify DATABASE_URL is correct (host, port, credentials)
2. Check security groups allow ECS to reach RDS
3. Verify RDS is in same VPC or VPC peering is configured
4. Test connection from ECS task using `psql` or `pg_isready`

### OpenAI API Errors

**Symptom**: `Error: Invalid API key` or `Rate limit exceeded`

**Solution**:
1. Verify OPENAI_API_KEY is correctly stored in Secrets Manager
2. Check API key is active on OpenAI platform
3. Monitor usage and upgrade plan if hitting rate limits
4. Implement exponential backoff for API calls

---

## Monitoring and Alerts

### CloudWatch Metrics

Monitor the following metrics:
- **ECS Task Count**: Track running tasks vs desired count
- **CPU/Memory Usage**: Monitor resource utilization
- **Error Rate**: Track application error logs
- **Response Time**: Monitor API latency

### CloudWatch Alarms

Set up alarms for:
- ECS task failures
- High error rates (>5% of requests)
- Database connection failures
- OpenAI API rate limit errors

### Logging

Ensure all services log to CloudWatch:
- NestJS: Use Winston logger
- Python: Use Python logging module
- Structured JSON logs for easier querying

---

## Future Enhancements (Phase 2)

- **AWS Secrets Rotation**: Implement automatic secret rotation
- **HashiCorp Vault**: Consider for multi-cloud secret management
- **Environment Variable Templates**: Create CloudFormation/CDK templates
- **Secret Versioning**: Track secret changes and enable rollback
- **Compliance Auditing**: Log all secret access for compliance
