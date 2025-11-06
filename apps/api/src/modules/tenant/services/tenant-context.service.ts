import { Injectable, BadRequestException, Logger } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { CompanyContextDto, CompanyContextResponseDto } from '../dto/company-context.dto'
import { CacheService } from '../../../common/services/cache.service'
import { CacheMetricsService } from '../../../common/services/cache-metrics.service'

/**
 * Service for managing company context data for tenants
 * Handles retrieval, updates, and validation of context information
 * Implements caching with Redis for performance optimization
 */
@Injectable()
export class TenantContextService {
  private readonly logger = new Logger(TenantContextService.name)

  // Request coalescing: track pending requests to avoid duplicate DB queries
  private pendingRequests = new Map<string, Promise<CompanyContextResponseDto>>()

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly metrics: CacheMetricsService,
  ) {}

  /**
   * Retrieve company context for a tenant
   * Implements caching with Redis and request coalescing
   * @param tenantId - The tenant's unique identifier
   * @returns The company context object, or empty object if not set
   */
  async getContext(tenantId: string): Promise<CompanyContextResponseDto> {
    const cacheKey = `tenant:context:${tenantId}`

    // Request coalescing: if already fetching, reuse promise
    if (this.pendingRequests.has(cacheKey)) {
      this.logger.debug(`Coalescing request for ${cacheKey}`)
      return this.pendingRequests.get(cacheKey)!
    }

    // Create new fetch promise
    const promise = this.fetchContext(tenantId, cacheKey)

    // Store promise for coalescing
    this.pendingRequests.set(cacheKey, promise)

    try {
      const result = await promise
      return result
    } finally {
      // Clean up pending request
      this.pendingRequests.delete(cacheKey)
    }
  }

  /**
   * Internal method to fetch context from cache or database
   * @param tenantId Tenant ID
   * @param cacheKey Cache key
   * @returns Company context
   */
  private async fetchContext(
    tenantId: string,
    cacheKey: string,
  ): Promise<CompanyContextResponseDto> {
    const startTime = Date.now()

    // Try Redis cache first
    try {
      const cached = await this.cache.get<CompanyContextResponseDto>(cacheKey)
      if (cached) {
        const latency = Date.now() - startTime
        this.metrics.recordCacheHit('context', latency)
        this.logger.debug(`Cache hit: ${cacheKey} (${latency}ms)`)
        return cached
      }
    } catch (error) {
      this.logger.warn(
        `Cache error for ${cacheKey}: ${error.message}, falling back to DB`,
      )
    }

    // Cache miss: record metric
    this.metrics.recordCacheMiss('context')
    this.logger.debug(`Cache miss: ${cacheKey}`)

    // Query database
    const dbStartTime = Date.now()
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        companyContext: true,
      },
    })

    const dbLatency = Date.now() - dbStartTime
    this.metrics.recordDbLatency('context', dbLatency)

    if (!tenant) {
      throw new BadRequestException('Tenant not found')
    }

    // Prepare response
    let context: CompanyContextResponseDto
    if (!tenant.companyContext || Object.keys(tenant.companyContext).length === 0) {
      context = {}
    } else {
      context = tenant.companyContext as CompanyContextResponseDto
    }

    // Populate cache for next request
    try {
      await this.cache.set(cacheKey, context)
      this.logger.debug(`Cache populated: ${cacheKey}`)
    } catch (error) {
      this.logger.warn(`Could not populate cache for ${cacheKey}: ${error.message}`)
    }

    return context
  }

  /**
   * Update company context for a tenant
   * Increments version and updates timestamp
   * @param tenantId - The tenant's unique identifier
   * @param context - Partial or full company context to update
   * @param userId - Optional user ID who made the change
   * @returns The updated company context
   */
  async updateContext(
    tenantId: string,
    context: Partial<CompanyContextDto>,
    userId?: string,
  ): Promise<CompanyContextResponseDto> {
    // Validate context before updating
    const errors = this.validateContext(context)
    if (errors.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      })
    }

    // Get current context to merge with new data
    const currentTenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        companyContext: true,
        contextVersion: true,
      },
    })

    if (!currentTenant) {
      throw new BadRequestException('Tenant not found')
    }

    // Merge with existing context
    const existingContextObj =
      typeof currentTenant.companyContext === 'object' &&
      currentTenant.companyContext !== null
        ? (currentTenant.companyContext as Record<string, unknown>)
        : {}

    const mergedContext = {
      ...existingContextObj,
      ...context,
    }

    const newVersion = (currentTenant.contextVersion || 1) + 1

    // Calculate changes for audit trail
    const changes = this.calculateChanges(existingContextObj, context)

    // Save version history before updating
    await this.prisma.contextVersion.create({
      data: {
        tenantId,
        version: currentTenant.contextVersion || 1,
        context: currentTenant.companyContext as any,
        changes: changes as any,
        changedBy: userId,
      },
    })

    // Update tenant with new context
    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        companyContext: mergedContext as any,
        contextUpdatedAt: new Date(),
        contextVersion: newVersion,
      },
      select: {
        companyContext: true,
      },
    })

    // Invalidate cache immediately (before returning)
    await this.invalidateContextCache(tenantId)

    return updated.companyContext as CompanyContextResponseDto
  }

  /**
   * Update a single field in company context atomically
   * @param tenantId - The tenant's unique identifier
   * @param field - The field name to update
   * @param value - The new value for the field
   * @returns The updated company context
   */
  async updateContextField(
    tenantId: string,
    field: string,
    value: unknown,
  ): Promise<CompanyContextResponseDto> {
    // Validate field is allowed
    const allowedFields = [
      'description',
      'industry',
      'companySize',
      'mainProducts',
      'targetCustomers',
      'businessModel',
      'strategicGoals',
      'culturalValues',
      'technicalConstraints',
      'preferredTone',
      'confidentialityLevel',
    ]

    if (!allowedFields.includes(field)) {
      throw new BadRequestException(`Field '${field}' is not allowed for update`)
    }

    // Validate the field value
    const contextWithField = { [field]: value }
    const errors = this.validateContext(contextWithField)
    if (errors.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      })
    }

    // Get current context
    const currentTenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        companyContext: true,
        contextVersion: true,
      },
    })

    if (!currentTenant) {
      throw new BadRequestException('Tenant not found')
    }

    // Update single field
    const existingContextObj =
      typeof currentTenant.companyContext === 'object' &&
      currentTenant.companyContext !== null
        ? (currentTenant.companyContext as Record<string, unknown>)
        : {}

    const updatedContext = {
      ...existingContextObj,
      [field]: value,
    }

    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        companyContext: updatedContext as any,
        contextUpdatedAt: new Date(),
        contextVersion: (currentTenant.contextVersion || 1) + 1,
      },
      select: {
        companyContext: true,
      },
    })

    // Invalidate cache
    await this.invalidateContextCache(tenantId)

    return updated.companyContext as CompanyContextResponseDto
  }

  /**
   * Reset company context to empty object
   * @param tenantId - The tenant's unique identifier
   */
  async resetContext(tenantId: string): Promise<void> {
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        companyContext: {},
        contextUpdatedAt: new Date(),
        contextVersion: 1,
      },
    })

    // Invalidate cache
    await this.invalidateContextCache(tenantId)
  }

  /**
   * Get context change history for a tenant
   * Returns paginated list of context versions with changes
   * @param tenantId - The tenant's unique identifier
   * @param limit - Maximum number of records to return
   * @param offset - Pagination offset
   * @returns Paginated context history
   */
  async getContextHistory(
    tenantId: string,
    limit = 5,
    offset = 0,
  ): Promise<{ data: any[]; total: number }> {
    // Query version history from ContextVersion table
    const versions = await this.prisma.contextVersion.findMany({
      where: { tenantId },
      orderBy: { version: 'desc' },
      take: limit,
      skip: offset,
      select: {
        version: true,
        context: true,
        changes: true,
        changedBy: true,
        createdAt: true,
      },
    })

    const total = await this.prisma.contextVersion.count({
      where: { tenantId },
    })

    return {
      data: versions.map((v) => ({
        version: v.version,
        timestamp: v.createdAt.toISOString(),
        changes: v.changes || [],
        changedBy: v.changedBy,
      })),
      total,
    }
  }

  /**
   * Revert company context to a previous version
   * @param tenantId - The tenant's unique identifier
   * @param version - Version number to revert to
   * @param userId - Optional user ID who initiated the revert
   * @returns Updated company context
   */
  async revertContext(
    tenantId: string,
    version: number,
    userId?: string,
  ): Promise<CompanyContextResponseDto> {
    // Validate tenant exists and get current state
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        contextVersion: true,
        companyContext: true,
      },
    })

    if (!tenant) {
      throw new BadRequestException('Tenant not found')
    }

    // Find the version to revert to
    const targetVersion = await this.prisma.contextVersion.findFirst({
      where: {
        tenantId,
        version,
      },
      select: {
        context: true,
        version: true,
      },
    })

    if (!targetVersion) {
      throw new BadRequestException(`Version ${version} not found`)
    }

    const newVersion = (tenant.contextVersion || 1) + 1

    // Save current context to version history before reverting
    await this.prisma.contextVersion.create({
      data: {
        tenantId,
        version: tenant.contextVersion || 1,
        context: tenant.companyContext as any,
        changes: [{ action: 'revert', fromVersion: version }] as any,
        changedBy: userId,
      },
    })

    // Revert to target version
    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        companyContext: targetVersion.context as any,
        contextUpdatedAt: new Date(),
        contextVersion: newVersion,
      },
      select: {
        companyContext: true,
      },
    })

    // Invalidate cache
    await this.invalidateContextCache(tenantId)

    return updated.companyContext as CompanyContextResponseDto
  }

  /**
   * Validate company context data
   * Checks field constraints and total character count
   * @param context - Context object to validate
   * @returns Array of validation error messages (empty if valid)
   */
  private validateContext(context: unknown): string[] {
    const errors: string[] = []
    const ctx = context as Record<string, unknown>

    if (!ctx) {
      return errors
    }

    // Validate individual fields
    if (ctx.description !== undefined) {
      const desc = ctx.description as string
      if (typeof desc !== 'string') {
        errors.push('Field "description" must be a string')
      } else if (desc.length > 500) {
        errors.push(
          `Field "description" exceeds 500 character limit (${desc.length} chars)`,
        )
      } else if (desc.length === 0) {
        errors.push('Field "description" cannot be empty')
      }
    }

    if (ctx.industry !== undefined) {
      const industry = ctx.industry as string
      if (typeof industry !== 'string') {
        errors.push('Field "industry" must be a string')
      } else if (industry.length > 100) {
        errors.push(
          `Field "industry" exceeds 100 character limit (${industry.length} chars)`,
        )
      }
    }

    if (ctx.targetCustomers !== undefined) {
      const customers = ctx.targetCustomers as string
      if (typeof customers !== 'string') {
        errors.push('Field "targetCustomers" must be a string')
      } else if (customers.length > 300) {
        errors.push(
          `Field "targetCustomers" exceeds 300 character limit (${customers.length} chars)`,
        )
      }
    }

    if (ctx.businessModel !== undefined) {
      const model = ctx.businessModel as string
      if (typeof model !== 'string') {
        errors.push('Field "businessModel" must be a string')
      } else if (model.length > 200) {
        errors.push(
          `Field "businessModel" exceeds 200 character limit (${model.length} chars)`,
        )
      }
    }

    if (ctx.technicalConstraints !== undefined) {
      const constraints = ctx.technicalConstraints as string
      if (typeof constraints !== 'string') {
        errors.push('Field "technicalConstraints" must be a string')
      } else if (constraints.length > 500) {
        errors.push(
          `Field "technicalConstraints" exceeds 500 character limit (${constraints.length} chars)`,
        )
      }
    }

    if (ctx.mainProducts !== undefined) {
      const products = ctx.mainProducts as string[]
      if (!Array.isArray(products)) {
        errors.push('Field "mainProducts" must be an array')
      } else if (products.length > 5) {
        errors.push(
          `Field "mainProducts" exceeds 5 items limit (${products.length} items)`,
        )
      } else {
        products.forEach((p, idx) => {
          if (typeof p !== 'string') {
            errors.push(`Field "mainProducts[${idx}]" must be a string`)
          } else if (p.length > 100) {
            errors.push(
              `Field "mainProducts[${idx}]" exceeds 100 character limit (${p.length} chars)`,
            )
          }
        })
      }
    }

    if (ctx.strategicGoals !== undefined && ctx.strategicGoals !== null) {
      const goals = ctx.strategicGoals as string[]
      if (!Array.isArray(goals)) {
        errors.push('Field "strategicGoals" must be an array')
      } else if (goals.length > 3) {
        errors.push(
          `Field "strategicGoals" exceeds 3 items limit (${goals.length} items)`,
        )
      } else {
        goals.forEach((g, idx) => {
          if (typeof g !== 'string') {
            errors.push(`Field "strategicGoals[${idx}]" must be a string`)
          } else if (g.length > 100) {
            errors.push(
              `Field "strategicGoals[${idx}]" exceeds 100 character limit (${g.length} chars)`,
            )
          }
        })
      }
    }

    if (ctx.culturalValues !== undefined && ctx.culturalValues !== null) {
      const values = ctx.culturalValues as string[]
      if (!Array.isArray(values)) {
        errors.push('Field "culturalValues" must be an array')
      } else if (values.length > 5) {
        errors.push(
          `Field "culturalValues" exceeds 5 items limit (${values.length} items)`,
        )
      } else {
        values.forEach((v, idx) => {
          if (typeof v !== 'string') {
            errors.push(`Field "culturalValues[${idx}]" must be a string`)
          } else if (v.length > 100) {
            errors.push(
              `Field "culturalValues[${idx}]" exceeds 100 character limit (${v.length} chars)`,
            )
          }
        })
      }
    }

    return errors
  }

  /**
   * Calculate changes between old and new context
   * @param oldContext - Previous context state
   * @param newContext - New context changes
   * @returns Array of change objects
   */
  private calculateChanges(
    oldContext: Record<string, unknown>,
    newContext: Record<string, unknown>,
  ): Array<{ field: string; oldValue: unknown; newValue: unknown }> {
    const changes: Array<{ field: string; oldValue: unknown; newValue: unknown }> = []

    // Check each field in newContext
    Object.keys(newContext).forEach((field) => {
      const oldValue = oldContext[field]
      const newValue = newContext[field]

      // Only record if values are different
      if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
        changes.push({
          field,
          oldValue,
          newValue,
        })
      }
    })

    return changes
  }

  /**
   * Invalidate context cache for a tenant
   * Called when context is updated, deleted, or reset
   * @param tenantId Tenant ID
   */
  async invalidateContextCache(tenantId: string): Promise<void> {
    const cacheKey = `tenant:context:${tenantId}`
    try {
      await this.cache.del(cacheKey)
      this.logger.debug(`Cache invalidated: ${cacheKey}`)
    } catch (error) {
      this.logger.warn(
        `Could not invalidate cache for ${cacheKey}: ${error.message}`,
      )
    }
  }

  /**
   * Get cache metrics for context caching
   * @returns Cache metrics including hit rate and latency stats
   */
  getMetrics(): {
    hits: number
    misses: number
    hitRate: number
    cacheLatency: {
      p50: number
      p95: number
      p99: number
      avg: number
      count: number
    }
    dbLatency: {
      p50: number
      p95: number
      p99: number
      avg: number
      count: number
    }
  } {
    return this.metrics.getMetrics('context')
  }
}
