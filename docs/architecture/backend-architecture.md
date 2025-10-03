# Backend Architecture

NestJS 10 modular architecture with Prisma ORM and microservice integration.

## Service Architecture (NestJS Modules)

```
apps/api/src/
├── main.ts                       # Application bootstrap
├── app.module.ts                 # Root module
├── common/                       # Shared utilities
│   ├── decorators/
│   │   ├── current-tenant.decorator.ts
│   │   └── current-user.decorator.ts
│   ├── filters/
│   │   └── http-exception.filter.ts
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   ├── tenant.guard.ts
│   │   └── usage-limit.guard.ts
│   ├── interceptors/
│   │   ├── logging.interceptor.ts
│   │   └── transform.interceptor.ts
│   └── middleware/
│       └── tenant-context.middleware.ts
├── modules/
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts
│   │   └── dto/
│   │       ├── register.dto.ts
│   │       └── login.dto.ts
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   └── dto/
│   │       └── update-user.dto.ts
│   ├── documents/
│   │   ├── documents.module.ts
│   │   ├── documents.controller.ts
│   │   ├── documents.service.ts
│   │   ├── ai-worker.client.ts   # HTTP client to Python AI Worker
│   │   └── dto/
│   │       └── upload-document.dto.ts
│   ├── chat/
│   │   ├── chat.module.ts
│   │   ├── chat.controller.ts
│   │   ├── chat.service.ts
│   │   ├── sse.service.ts        # Server-Sent Events streaming
│   │   └── dto/
│   │       ├── create-session.dto.ts
│   │       └── send-message.dto.ts
│   ├── usage/
│   │   ├── usage.module.ts
│   │   ├── usage.controller.ts
│   │   └── usage.service.ts
│   └── tenant/
│       ├── tenant.module.ts
│       └── tenant.service.ts
├── config/
│   ├── database.config.ts
│   └── jwt.config.ts
└── prisma/
    ├── prisma.service.ts
    └── schema.prisma
```

---

## NestJS Module Example (Documents Module)

```typescript
// modules/documents/documents.module.ts
import { Module } from '@nestjs/common';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { AIWorkerClient } from './ai-worker.client';
import { PrismaService } from '../../prisma/prisma.service';
import { UsageModule } from '../usage/usage.module';

@Module({
  imports: [UsageModule],
  controllers: [DocumentsController],
  providers: [DocumentsService, AIWorkerClient, PrismaService],
  exports: [DocumentsService],
})
export class DocumentsModule {}

// modules/documents/documents.controller.ts
import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UsageLimitGuard } from '../../common/guards/usage-limit.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { DocumentsService } from './documents.service';

@Controller('documents')
@UseGuards(JwtAuthGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  @UseGuards(UsageLimitGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @CurrentTenant() tenantId: string,
  ) {
    return this.documentsService.uploadDocument(file, tenantId);
  }

  @Get()
  async getDocuments(@CurrentTenant() tenantId: string) {
    return this.documentsService.findAllByTenant(tenantId);
  }

  @Delete(':id')
  async deleteDocument(
    @Param('id') id: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.documentsService.deleteDocument(id, tenantId);
  }
}
```

---

## Authentication Implementation

### JWT Strategy

```typescript
// modules/auth/strategies/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any) {
    return {
      userId: payload.sub,
      tenantId: payload.tenant_id,
      email: payload.email,
    };
  }
}
```

### Tenant Isolation Guard

```typescript
// common/guards/tenant.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Extract tenant_id from JWT and inject into request
    if (user?.tenantId) {
      request.tenantId = user.tenantId;
      return true;
    }

    return false;
  }
}
```

---

## AI Worker Integration

```typescript
// modules/documents/ai-worker.client.ts
import { Injectable, HttpService } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AIWorkerClient {
  private readonly baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get('AI_WORKER_URL') || 'http://ai-worker:8000';
  }

  async processDocument(documentId: string, tenantId: string, filePath: string, fileType: string) {
    const response = await this.httpService.post(`${this.baseUrl}/ai/process-document`, {
      document_id: documentId,
      tenant_id: tenantId,
      file_path: filePath,
      file_type: fileType,
    }).toPromise();

    return response.data;
  }

  async queryRAG(query: string, tenantId: string, sessionHistory: any[], stream = true) {
    // Return readable stream for SSE
    const response = await fetch(`${this.baseUrl}/ai/rag-query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        tenant_id: tenantId,
        session_history: sessionHistory,
        stream,
      }),
    });

    return response.body; // Return ReadableStream
  }
}
```

---
