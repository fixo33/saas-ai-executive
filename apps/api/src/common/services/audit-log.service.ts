import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

/**
 * Audit Log Service
 *
 * Manages audit logging for all context operations.
 * Provides immutable audit trail for compliance and security monitoring.
 *
 * Features:
 * - Logs all CRUD operations on company context
 * - Tracks user, tenant, IP, and user agent
 * - Stores before/after snapshots
 * - 90-day retention policy
 * - Immutable logs (cannot be modified by users)
 */
@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name)

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Log a context operation
   *
   * @param data - Audit log data
   */
  async logContextOperation(data: {
    tenantId: string
    userId: string
    operation: 'CREATE' | 'UPDATE' | 'PATCH' | 'DELETE' | 'REVERT'
    oldValue?: any
    newValue?: any
    ipAddress?: string
    userAgent?: string
  }): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          tenantId: data.tenantId,
          userId: data.userId,
          operation: data.operation,
          entityType: 'CONTEXT',
          entityId: data.tenantId, // For context, entity ID is the tenant ID
          oldValue: data.oldValue || null,
          newValue: data.newValue || null,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        },
      })

      this.logger.log(
        `Audit log created: tenant=${data.tenantId}, user=${data.userId}, operation=${data.operation}`,
      )
    } catch (error) {
      // Log error but don't fail the main operation
      this.logger.error(
        `Failed to create audit log: ${error.message}`,
        error.stack,
      )
    }
  }

  /**
   * Get audit logs for a tenant
   *
   * @param tenantId - Tenant ID
   * @param options - Query options
   * @returns Paginated audit logs
   */
  async getAuditLogs(
    tenantId: string,
    options: {
      limit?: number
      offset?: number
      operation?: string
      startDate?: Date
      endDate?: Date
    } = {},
  ) {
    const { limit = 50, offset = 0, operation, startDate, endDate } = options

    const where: any = { tenantId }

    if (operation) {
      where.operation = operation
    }

    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) where.createdAt.gte = startDate
      if (endDate) where.createdAt.lte = endDate
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.auditLog.count({ where }),
    ])

    return {
      logs,
      total,
      limit,
      offset,
      hasMore: offset + logs.length < total,
    }
  }

  /**
   * Get audit logs for a specific user
   *
   * @param userId - User ID
   * @param limit - Maximum number of logs to return
   * @returns Recent audit logs for the user
   */
  async getUserAuditLogs(userId: string, limit = 50) {
    return this.prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })
  }

  /**
   * Delete audit logs older than retention period
   *
   * Default retention: 90 days
   * This should be called by a scheduled task
   *
   * @param retentionDays - Number of days to retain logs
   * @returns Number of deleted logs
   */
  async cleanupOldLogs(retentionDays = 90): Promise<number> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays)

    try {
      const result = await this.prisma.auditLog.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate,
          },
        },
      })

      this.logger.log(
        `Cleaned up ${result.count} audit logs older than ${retentionDays} days`,
      )

      return result.count
    } catch (error) {
      this.logger.error(
        `Failed to cleanup old audit logs: ${error.message}`,
        error.stack,
      )
      throw error
    }
  }

  /**
   * Get statistics about audit logs
   *
   * @param tenantId - Tenant ID
   * @returns Audit log statistics
   */
  async getAuditStats(tenantId: string) {
    const [total, byOperation, recent] = await Promise.all([
      this.prisma.auditLog.count({ where: { tenantId } }),
      this.prisma.auditLog.groupBy({
        by: ['operation'],
        where: { tenantId },
        _count: true,
      }),
      this.prisma.auditLog.findFirst({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
      }),
    ])

    return {
      total,
      byOperation: byOperation.reduce(
        (acc, item) => {
          acc[item.operation] = item._count
          return acc
        },
        {} as Record<string, number>,
      ),
      lastActivity: recent?.createdAt || null,
    }
  }
}
