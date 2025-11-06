# Docker Setup Guide

This guide covers the complete setup of Docker for the SaaS AI Executive application.

## Prerequisites

### System Requirements
- **Docker Engine**: 24.0+
- **Docker Compose**: 2.20+
- **Operating System**: Linux, macOS, or Windows with WSL2
- **Memory**: Minimum 8GB RAM (16GB recommended)
- **Storage**: Minimum 20GB free disk space

### Installation

#### Windows
1. Download Docker Desktop for Windows from [docker.com](https://www.docker.com/products/docker-desktop/)
2. Run the installer and follow the setup wizard
3. Restart your computer when prompted
4. Verify installation:
   ```bash
   docker --version
   docker compose version
   ```

#### macOS
1. Download Docker Desktop for Mac from [docker.com](https://www.docker.com/products/docker-desktop/)
2. Drag Docker.app to Applications folder
3. Launch Docker Desktop
4. Verify installation:
   ```bash
   docker --version
   docker compose version
   ```

#### Linux (Ubuntu/Debian)
```bash
# Update package index
sudo apt-get update

# Install packages to allow apt to use a repository over HTTPS
sudo apt-get install \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

# Add Docker's official GPG key
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# Set up the repository
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker Engine
sudo apt-get update
sudo apt-get install docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Add your user to the docker group
sudo usermod -aG docker $USER

# Log out and log back in for group changes to take effect
```

## Project Setup

### 1. Clone Repository
```bash
git clone https://github.com/your-username/saas-ai-executive.git
cd saas-ai-executive
```

### 2. Environment Configuration

#### Development Environment
```bash
# Copy environment template
cp compose/.env.example compose/.env.local

# Edit the file with your configuration
nano compose/.env.local
```

Required environment variables:
- `POSTGRES_DB`: Database name
- `POSTGRES_USER`: Database user
- `POSTGRES_PASSWORD`: Database password
- `JWT_SECRET`: JWT secret key
- `NEXTAUTH_SECRET`: NextAuth secret key
- `OPENAI_API_KEY`: OpenAI API key

#### Production Environment
```bash
# Copy production template
cp compose/.env.prod.example compose/.env.prod

# Edit with production values
nano compose/.env.prod
```

### 3. Build Docker Images
```bash
# Build all images
./scripts/docker-build.sh

# Or build with specific tag
./scripts/docker-build.sh v1.0.0
```

### 4. Start Services

#### Development
```bash
cd compose
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

#### Production
```bash
cd compose
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Verification

### Health Check
```bash
# Check all services health
./scripts/health-check.sh
```

### Access Points

#### Development
- **Web Application**: http://localhost:3000
- **API**: http://localhost:3001
- **AI Worker**: http://localhost:8000
- **PostgreSQL**: localhost:5432
- **pgAdmin**: http://localhost:5050

#### Production
- **Web Application**: https://your-domain.com
- **API**: https://api.your-domain.com
- **Traefik Dashboard**: https://your-domain.com:8080

## Common Commands

### Logs
```bash
# View all logs
./scripts/logs.sh

# Follow specific service logs
./scripts/logs.sh web --follow

# View last 100 lines
./scripts/logs.sh api --tail=100
```

### Database Management
```bash
# Run migrations
./scripts/migrate.sh deploy

# Create backup
./scripts/backup.sh

# Restore from backup
./scripts/restore.sh backup_file.sql.gz
```

### Docker Management
```bash
# Stop all services
cd compose && docker-compose down

# Restart services
cd compose && docker-compose restart

# Rebuild specific service
cd compose && docker-compose up -d --build web

# Cleanup unused resources
./scripts/cleanup.sh images
```

## Troubleshooting

### Common Issues

#### Port Conflicts
If ports are already in use, modify the port mappings in `compose/docker-compose.yml`:
```yaml
ports:
  - "3001:3001"  # Change to "3002:3001" if port 3001 is occupied
```

#### Memory Issues
Increase Docker memory allocation in Docker Desktop settings:
1. Open Docker Desktop
2. Go to Settings → Resources
3. Increase memory to 8GB or more
4. Click Apply & Restart

#### Permission Issues (Linux)
```bash
# Fix Docker permission issues
sudo chmod 666 /var/run/docker.sock
```

#### Build Failures
```bash
# Clean build cache
docker builder prune -f

# Rebuild from scratch
./scripts/docker-build.sh
```

### Debug Commands
```bash
# Check container status
docker-compose ps

# Inspect container
docker inspect saas-web

# Execute commands in container
docker-compose exec web sh

# View resource usage
docker stats
```

## Next Steps

After completing this setup:

1. [Development Guide](./DOCKER-DEV.md) - Learn development workflows
2. [Production Deployment](./DOCKER-PROD.md) - Deploy to production
3. [Troubleshooting Guide](./DOCKER-TROUBLESHOOTING.md) - Common issues and solutions

## Support

If you encounter issues:

1. Check the troubleshooting guide
2. Review service logs: `./scripts/logs.sh`
3. Check GitHub issues
4. Create a new issue with:
   - Operating system and version
   - Docker version
   - Error messages from logs
   - Steps to reproduce