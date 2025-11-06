# Docker Production Deployment Guide

This guide covers production deployment of the SaaS AI Executive application using Docker Compose and Traefik.

## Prerequisites

### Server Requirements
- **Operating System**: Ubuntu 22.04 LTS (recommended)
- **CPU**: Minimum 4 cores (8 cores recommended)
- **RAM**: Minimum 8GB (16GB recommended)
- **Storage**: Minimum 50GB SSD
- **Network**: Static IP address
- **Domain**: Custom domain for SSL certificates

### Software Requirements
- **Docker Engine**: 24.0+
- **Docker Compose**: 2.20+
- **Domain Name**: For Let's Encrypt SSL certificates
- **Firewall**: Port 80 and 443 must be open

## Server Setup

### 1. Install Docker on Ubuntu
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install prerequisites
sudo apt install -y apt-transport-https ca-certificates curl software-properties-common

# Add Docker's GPG key
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Add Docker repository
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Add user to docker group
sudo usermod -aG docker $USER

# Configure Docker to start on boot
sudo systemctl enable docker
sudo systemctl start docker

# Log out and log back in for group changes to take effect
```

### 2. Configure Firewall
```bash
# Allow SSH (if not already allowed)
sudo ufw allow 22

# Allow HTTP and HTTPS
sudo ufw allow 80
sudo ufw allow 443

# Enable firewall
sudo ufw enable
```

### 3. Set Up Domain
- Point your domain's A record to your server's IP address
- Ensure DNS propagation (can take a few minutes to a few hours)

## Application Deployment

### 1. Clone Repository
```bash
# Clone the repository
git clone https://github.com/your-username/saas-ai-executive.git
cd saas-ai-executive
```

### 2. Configure Production Environment
```bash
# Copy production environment template
cp compose/.env.prod.example compose/.env.prod

# Edit production environment
nano compose/.env.prod
```

**Critical Production Settings:**
```bash
# Domain Configuration
DOMAIN_URL=https://your-domain.com
API_URL=https://api.your-domain.com

# Database (use strong passwords!)
POSTGRES_DB=saas_ai_executive_prod
POSTGRES_USER=saas_user
POSTGRES_PASSWORD=your-super-strong-password-here
DATABASE_URL=postgresql://saas_user:your-super-strong-password-here@db:5432/saas_ai_executive_prod

# Security (generate strong secrets!)
JWT_SECRET=your-super-strong-jwt-secret-key-32-chars-minimum
NEXTAUTH_SECRET=your-super-strong-nextauth-secret-key-32-chars-minimum

# OpenAI
OPENAI_API_KEY=your-production-openai-api-key

# Let's Encrypt
LETSENCRYPT_EMAIL=your-email@your-domain.com

# Production
NODE_ENV=production
```

### 3. Generate SSL Certificates
```bash
# Create acme.json file for Let's Encrypt
touch compose/traefik/acme.json
chmod 600 compose/traefik/acme.json
```

### 4. Build and Deploy
```bash
# Build all Docker images
./scripts/docker-build.sh

# Start production services
cd compose
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 5. Verify Deployment
```bash
# Check service health
../../scripts/health-check.sh

# Check Traefik dashboard (should be accessible)
curl http://localhost:8080

# Check SSL certificates
curl -I https://your-domain.com
```

## Service Configuration

### Traefik Reverse Proxy
Traefik automatically:
- Handles HTTP to HTTPS redirection
- Manages SSL certificates via Let's Encrypt
- Load balances between service instances
- Provides real-time metrics and dashboard

**Access Traefik Dashboard**: https://your-domain.com:8080

### Resource Limits
Production services include resource limits:
- **Web**: 512MB memory, 0.5 CPU
- **API**: 1GB memory, 1.0 CPU
- **Worker**: 2GB memory, 1.5 CPU
- **Database**: 2GB memory, 1.0 CPU

### Health Checks
All services include health checks:
- **Interval**: Every 30 seconds
- **Timeout**: 10 seconds
- **Retries**: 3 attempts
- **Start Period**: 40 seconds

## SSL/HTTPS Configuration

### Let's Encrypt Certificates
Traefik automatically obtains and renews SSL certificates:
- **Domain**: your-domain.com
- **API Domain**: api.your-domain.com
- **Email**: your-email@your-domain.com

### Certificate Renewal
Certificates are automatically renewed 30 days before expiration.

### HTTPS Security
- TLS 1.2+ only
- Strong cipher suites
- HSTS headers
- Secure cookie flags

## Database Management

### Backups
```bash
# Create automated backup
echo "0 2 * * * cd /path/to/saas-ai-executive && ./scripts/backup.sh daily_backup" | sudo crontab -

# Manual backup
./scripts/backup.sh production_backup_$(date +%Y%m%d)
```

### Backup Storage
Store backups off-site:
```bash
# Upload to AWS S3
aws s3 cp compose/backups/ s3://your-backup-bucket/ --recursive

# Or use rclone for other providers
rclone copy compose/backups/ remote:backups/
```

### Database Maintenance
```bash
# Run VACUUM and ANALYZE monthly
docker-compose exec db psql -U saas_user -d saas_ai_executive_prod -c "VACUUM ANALYZE;"

# Update statistics
docker-compose exec db psql -U saas_user -d saas_ai_executive_prod -c "ANALYZE;"
```

## Monitoring and Logging

### Application Logs
```bash
# View all logs
./scripts/logs.sh

# Follow specific service logs
./scripts/logs.sh api --follow

# View logs with timestamps
docker-compose logs -t api
```

### System Monitoring
```bash
# Check resource usage
docker stats

# Check disk usage
df -h
docker system df

# Check memory usage
free -h
```

### Health Monitoring
```bash
# Continuous health check
watch -n 30 ./scripts/health-check.sh

# Health check with alerts
./scripts/health-check.sh || echo "Services unhealthy!" | mail -s "Production Alert" admin@your-domain.com
```

## Security Configuration

### Network Security
- All internal services communicate via Docker network
- Only web-facing services (web, api) are exposed via Traefik
- Database and worker are not directly accessible from internet

### Application Security
- Environment variables contain all sensitive configuration
- No hardcoded credentials in code or configuration files
- SSL/TLS encryption for all external communication
- Security headers added by Traefik

### Firewall Rules
```bash
# Only allow necessary ports
sudo ufw allow 22/tcp  # SSH
sudo ufw allow 80/tcp  # HTTP
sudo ufw allow 443/tcp # HTTPS
sudo ufw enable
```

## Updates and Maintenance

### Application Updates
```bash
# Pull latest code
git pull origin main

# Build new images
./scripts/docker-build.sh

# Update services
cd compose
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### System Updates
```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Update Docker
sudo apt install docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Reboot if kernel was updated
sudo reboot
```

### Zero-Downtime Deployment
```bash
# Deploy with rolling updates
docker-compose up -d --no-deps web
docker-compose up -d --no-deps api
docker-compose up -d --no-deps worker
```

## Troubleshooting

### Common Issues

#### SSL Certificate Issues
```bash
# Check acme.json permissions
ls -la compose/traefik/acme.json

# Check Let's Encrypt rate limits
curl https://letsencrypt.net/docs/rate-limits

# Manual certificate renewal
docker-compose restart traefik
```

#### Service Not Starting
```bash
# Check service logs
docker-compose logs web

# Check configuration
docker-compose config

# Restart service
docker-compose restart web
```

#### Performance Issues
```bash
# Check resource usage
docker stats

# Optimize database
docker-compose exec db psql -U saas_user -d saas_ai_executive_prod -c "REINDEX DATABASE saas_ai_executive_prod;"

# Scale services if needed
docker-compose up -d --scale api=2
```

### Debug Commands
```bash
# Access service shell
docker-compose exec web sh
docker-compose exec api bash

# Inspect service configuration
docker-compose config
docker inspect saas-web

# Check network connectivity
docker-compose exec web curl -f http://api:3001/health
```

## Disaster Recovery

### Backup Recovery
```bash
# Restore from backup
./scripts/restore.sh backup_file.sql.gz

# Verify data integrity
docker-compose exec db psql -U saas_user -d saas_ai_executive_prod -c "SELECT COUNT(*) FROM users;"
```

### Service Recovery
```bash
# Recreate all services
docker-compose down
docker-compose up -d

# Recreate specific service
docker-compose up -d --force-recreate web
```

### Complete Recovery
```bash
# Stop all services
docker-compose down

# Remove volumes (WARNING: deletes all data)
docker-compose down -v

# Restore from backup
# (see backup recovery section)

# Start services
docker-compose up -d
```

## Best Practices

### Production Checklist
- [ ] Strong passwords for all services
- [ ] SSL certificates configured
- [ ] Backup schedule configured
- [ ] Monitoring and alerting setup
- [ ] Firewall rules configured
- [ ] Log rotation configured
- [ ] Resource limits appropriate
- [ ] Security scan completed
- [ ] Load testing performed
- [ ] Documentation updated

### Maintenance Schedule
- **Daily**: Check service health, review backups
- **Weekly**: Review logs, update security patches
- **Monthly**: Database maintenance, system updates
- **Quarterly**: Performance optimization, security audit

## Next Steps

1. [Setup Guide](./DOCKER-SETUP.md) - Initial setup
2. [Development Guide](./DOCKER-DEV.md) - Local development
3. [Troubleshooting Guide](./DOCKER-TROUBLESHOOTING.md) - Common issues