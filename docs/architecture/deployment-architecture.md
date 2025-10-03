# Deployment Architecture

## Deployment Strategy

### Frontend Deployment (Vercel)

- **Platform:** Vercel
- **Build Command:** `cd apps/web && npm run build`
- **Output Directory:** `apps/web/.next`
- **Environment:** Serverless Edge Functions
- **CDN:** Vercel Edge Network (global)
- **Regions:** Auto (closest to user)

**Vercel Configuration (vercel.json):**

```json
{
  "buildCommand": "cd apps/web && npm run build",
  "outputDirectory": "apps/web/.next",
  "framework": "nextjs",
  "installCommand": "npm install",
  "env": {
    "NEXT_PUBLIC_API_URL": "@api-url"
  }
}
```

**Deployment Process:**
1. Push to `main` branch triggers automatic deployment
2. Vercel builds Next.js app
3. Static assets deployed to Edge CDN
4. Serverless functions deployed to Edge Network
5. Preview deployments for PR branches

---

### Backend Deployment (AWS ECS Fargate)

**NestJS API:**
- **Platform:** AWS ECS Fargate
- **Build:** Docker container
- **Deployment Method:** Blue/Green via GitHub Actions
- **Load Balancer:** Application Load Balancer (ALB)
- **Auto-Scaling:** CPU-based (target: 70%)

**Python AI Worker:**
- **Platform:** AWS ECS Fargate
- **Build:** Docker container
- **Internal Service:** Not exposed to internet, ALB internal only
- **Auto-Scaling:** Request count-based

**Database:**
- **Platform:** AWS RDS PostgreSQL 15
- **Instance Type:** db.t4g.medium (MVP), scale to db.r6g for production
- **Multi-AZ:** No (MVP), Yes (Production)
- **Backups:** Daily automated snapshots (7-day retention)

**File Storage:**
- **MVP:** Local filesystem in ECS task (`/uploads` volume)
- **Phase 2:** Migrate to S3 with EFS for shared volume

---

## CI/CD Pipeline

### GitHub Actions Workflow (Deploy Backend)

```yaml