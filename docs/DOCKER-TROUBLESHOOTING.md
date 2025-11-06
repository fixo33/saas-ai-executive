# Docker Troubleshooting Guide

This guide covers common issues and solutions for the Dockerized SaaS AI Executive application.

## Quick Diagnosis

### Health Check First
```bash
# Run comprehensive health check
./scripts/health-check.sh

# Check container status
cd compose && docker-compose ps

# Check resource usage
docker stats
```

## Common Issues

### 1. Services Won't Start

#### Symptoms
- Containers stuck in "restarting" state
- Services immediately exit
- Health checks failing

#### Diagnosis
```bash
# Check service logs
docker-compose logs web
docker-compose logs api
docker-compose logs worker
docker-compose logs db

# Check configuration
docker-compose config

# Check for port conflicts
netstat -tulpn | grep :3000
netstat -tulpn | grep :3001
```

#### Solutions

**Port Conflicts**
```bash
# Change port in docker-compose.yml
ports:
  - "3002:3000"  # Use different host port

# Or stop conflicting service
sudo systemctl stop nginx  # If nginx is using port 80
```

**Permission Issues**
```bash
# Fix Docker permissions
sudo chmod 666 /var/run/docker.sock

# Add user to docker group
sudo usermod -aG docker $USER
# Log out and log back in
```

**Resource Limits**
```bash
# Check system resources
free -h
df -h

# Increase Docker memory in Docker Desktop settings
```

### 2. Database Issues

#### Symptoms
- Database connection refused
- Migration failures
- "Database does not exist" errors

#### Diagnosis
```bash
# Check database health
docker-compose exec db pg_isready -U postgres

# Test connection from API
docker-compose exec api npm run db:test

# Check database logs
docker-compose logs db
```

#### Solutions

**Database Not Ready**
```bash
# Wait for database to be healthy
docker-compose ps db

# Manual database restart
docker-compose restart db

# Recreate database (WARNING: deletes data)
docker-compose down
docker volume rm compose_postgres_data
docker-compose up -d db
```

**Migration Issues**
```bash
# Check migration status
./scripts/migrate.sh status

# Reset migrations (WARNING: deletes data)
./scripts/migrate.sh reset

# Manual migration
docker-compose exec api npm run prisma:migrate:deploy
```

**Permission Issues**
```bash
# Fix database permissions
docker-compose exec db psql -U postgres -c "ALTER USER postgres CREATEDB;"
docker-compose exec db psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE saas_ai_executive TO postgres;"
```

### 3. Build Issues

#### Symptoms
- Docker build fails
- Module not found errors
- npm install failures

#### Diagnosis
```bash
# Check build logs
docker-compose build web
docker-compose build api
docker-compose build worker

# Check for syntax errors
docker-compose config
```

#### Solutions

**Missing Dependencies**
```bash
# Clear npm cache
docker-compose exec web npm cache clean --force

# Rebuild without cache
docker-compose build --no-cache web

# Check package.json syntax
cat apps/web/package.json | jq .
```

**TypeScript Errors**
```bash
# Check TypeScript configuration
cat apps/web/tsconfig.json

# Run TypeScript check
docker-compose exec web npx tsc --noEmit

# Temporary fix for Docker builds
# (TypeScript errors are ignored in production builds)
```

**Build Context Issues**
```bash
# Check .dockerignore files
cat docker/.dockerignore
cat docker/web/.dockerignore

# Remove problematic files from build context
echo "node_modules" >> docker/.dockerignore
echo ".git" >> docker/.dockerignore
```

### 4. Network Issues

#### Symptoms
- Services can't communicate
- Connection refused errors
- DNS resolution failures

#### Diagnosis
```bash
# Check network configuration
docker network ls
docker network inspect compose_saas-network

# Test inter-service communication
docker-compose exec web curl -f http://api:3001/health
docker-compose exec api ping db
```

#### Solutions

**Network Configuration**
```bash
# Recreate network
docker-compose down
docker network prune
docker-compose up -d

# Check service names in docker-compose.yml
# Ensure they match the network configuration
```

**Firewall Issues**
```bash
# Check firewall rules
sudo ufw status
sudo iptables -L

# Allow Docker traffic
sudo ufw allow from 172.28.0.0/16
```

### 5. SSL/HTTPS Issues

#### Symptoms
- Certificate errors
- HTTPS redirects not working
- Let's Encrypt failures

#### Diagnosis
```bash
# Check Traefik logs
docker-compose logs traefik

# Check certificate file
ls -la compose/traefik/acme.json
cat compose/traefik/acme.json

# Test SSL configuration
curl -I https://your-domain.com
openssl s_client -connect your-domain.com:443
```

#### Solutions

**Certificate Issues**
```bash
# Fix acme.json permissions
chmod 600 compose/traefik/acme.json
chown root:root compose/traefik/acme.json

# Restart Traefik
docker-compose restart traefik

# Check domain DNS configuration
nslookup your-domain.com
```

**Let's Encrypt Rate Limits**
```bash
# Wait for rate limit to reset (typically 1 hour)
# Or use Let's Encrypt staging environment

# Update traefik.yml for staging
# Uncomment staging server configuration
```

### 6. Performance Issues

#### Symptoms
- Slow response times
- High memory usage
- Services becoming unresponsive

#### Diagnosis
```bash
# Check resource usage
docker stats
docker system df
free -h
df -h

# Check application logs for errors
./scripts/logs.sh

# Profile application performance
docker-compose exec api npm run profile
```

#### Solutions

**Memory Issues**
```bash
# Check for memory leaks
docker stats --no-stream

# Increase memory limits in docker-compose.prod.yml
deploy:
  resources:
    limits:
      memory: 2G  # Increase as needed

# Restart services to free memory
docker-compose restart
```

**Database Performance**
```bash
# Check database connections
docker-compose exec db psql -U postgres -c "SELECT count(*) FROM pg_stat_activity;"

# Optimize database
docker-compose exec db psql -U postgres -c "VACUUM ANALYZE;"

# Check slow queries
docker-compose exec db psql -U postgres -c "SELECT * FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"
```

## Environment-Specific Issues

### Development Environment

#### Hot Reload Not Working
```bash
# Check volume mounts
docker-compose exec web ls -la apps/web/src

# Restart service
docker-compose restart web

# Check for file permission issues
ls -la apps/web/src/
```

#### npm Install Failures
```bash
# Clear npm cache
docker-compose exec web rm -rf node_modules package-lock.json
docker-compose exec web npm install

# Use npm ci for production builds
docker-compose exec web npm ci
```

### Production Environment

#### SSL Certificate Issues
```bash
# Check certificate expiration
curl -I https://your-domain.com

# Force certificate renewal
docker-compose exec traefik rm -f /acme.json
docker-compose restart traefik
```

#### Service Scaling Issues
```bash
# Check if scaling is supported
docker-compose config | grep deploy

# Scale services
docker-compose up -d --scale api=2 --scale worker=2

# Check load balancer configuration
curl -H "Host: api.your-domain.com" http://localhost/api/health
```

## Advanced Troubleshooting

### Debug Mode
```bash
# Run services in debug mode
cd compose
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up

# Access container shell for debugging
docker-compose exec web sh
docker-compose exec api bash
```

### Log Analysis
```bash
# Filter logs by error level
docker-compose logs api | grep ERROR

# Get last 100 lines
docker-compose logs --tail=100 web

# Real-time log monitoring
docker-compose logs -f | grep -E "(ERROR|WARN)"
```

### System Inspection
```bash
# Inspect container details
docker inspect saas-web
docker inspect saas-api

# Check container processes
docker-compose exec web ps aux

# Check container filesystem
docker-compose exec web ls -la /app
```

## Recovery Procedures

### Service Recovery
```bash
# Restart all services
docker-compose restart

# Recreate specific service
docker-compose up -d --force-recreate web

# Full service reset
docker-compose down
docker-compose up -d
```

### Data Recovery
```bash
# Restore from backup
./scripts/restore.sh backup_file.sql.gz

# Check data integrity
docker-compose exec db psql -U postgres -c "SELECT COUNT(*) FROM users;"
```

### Complete Reset
```bash
# WARNING: This deletes all data
docker-compose down -v
docker system prune -a --volumes
docker-compose up -d
```

## Getting Help

### Collect Information
```bash
# Create support bundle
mkdir -p support
docker-compose logs > support/logs.txt
docker-compose config > support/config.yml
docker stats --no-stream > support/stats.txt
docker system df > support/system-info.txt
docker info > support/docker-info.txt

# Compress and share
tar -czf support-bundle.tar.gz support/
```

### Community Resources
- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Traefik Documentation](https://doc.traefik.io/traefik/)
- [PostgreSQL Docker Hub](https://hub.docker.com/_/postgres)

### When to Ask for Help
Create a GitHub issue with:
- Operating system and Docker versions
- Complete error messages
- Steps to reproduce
- Relevant logs and configuration
- What you've already tried