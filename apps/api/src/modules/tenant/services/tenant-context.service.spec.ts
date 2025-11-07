import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException } from '@nestjs/common'
import { TenantContextService } from './tenant-context.service'
import { PrismaService } from '../../../prisma/prisma.service'
import { CacheService } from '../../../common/services/cache.service'
import { CacheMetricsService } from '../../../common/services/cache-metrics.service'
import {
  CompanyContextDto,
  CompanySizeEnum,
  PreferredToneEnum,
  ConfidentialityLevelEnum,
} from '../dto/company-context.dto'

describe('TenantContextService', () => {
  let service: TenantContextService
  let prisma: PrismaService
  let cache: CacheService
  let metrics: CacheMetricsService

  const mockTenantId = 'test-tenant-id'

  const mockPrismaService = {
    tenant: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    contextVersion: {
      create: jest.fn(),
    },
  }

  const mockCacheService = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    invalidatePattern: jest.fn(),
    isRedisAvailable: jest.fn().mockReturnValue(true),
  }

  const mockMetricsService = {
    recordCacheHit: jest.fn(),
    recordCacheMiss: jest.fn(),
    recordDbLatency: jest.fn(),
    getMetrics: jest.fn().mockReturnValue({
      hits: 0,
      misses: 0,
      hitRate: 0,
    }),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantContextService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
        {
          provide: CacheMetricsService,
          useValue: mockMetricsService,
        },
      ],
    }).compile()

    service = module.get<TenantContextService>(TenantContextService)
    prisma = module.get<PrismaService>(PrismaService)
    cache = module.get<CacheService>(CacheService)
    metrics = module.get<CacheMetricsService>(CacheMetricsService)

    jest.clearAllMocks()
  })

  describe('getContext', () => {
    it('should return cached context on cache hit', async () => {
      const mockContext = {
        description: 'Test company',
        industry: 'Technology',
        companySize: CompanySizeEnum.SMALL,
      }

      mockCacheService.get.mockResolvedValue(mockContext)

      const result = await service.getContext(mockTenantId)

      expect(result).toEqual(mockContext)
      expect(mockCacheService.get).toHaveBeenCalledWith(
        `tenant:context:${mockTenantId}`,
      )
      expect(mockMetricsService.recordCacheHit).toHaveBeenCalledWith(
        'context',
        expect.any(Number),
      )
      expect(mockPrismaService.tenant.findUnique).not.toHaveBeenCalled()
    })

    it('should retrieve from database on cache miss and populate cache', async () => {
      const mockContext = {
        description: 'Test company',
        industry: 'Technology',
        companySize: CompanySizeEnum.SMALL,
      }

      mockCacheService.get.mockResolvedValue(null) // Cache miss
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: mockContext,
      })

      const result = await service.getContext(mockTenantId)

      expect(result).toEqual(mockContext)
      expect(mockMetricsService.recordCacheMiss).toHaveBeenCalledWith('context')
      expect(mockMetricsService.recordDbLatency).toHaveBeenCalledWith(
        'context',
        expect.any(Number),
      )
      expect(mockPrismaService.tenant.findUnique).toHaveBeenCalledWith({
        where: { id: mockTenantId },
        select: { companyContext: true },
      })
      expect(mockCacheService.set).toHaveBeenCalledWith(
        `tenant:context:${mockTenantId}`,
        mockContext,
      )
    })

    it('should fallback to database when cache throws error', async () => {
      const mockContext = {
        description: 'Test company',
        industry: 'Technology',
      }

      mockCacheService.get.mockRejectedValue(new Error('Redis connection error'))
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: mockContext,
      })

      const result = await service.getContext(mockTenantId)

      expect(result).toEqual(mockContext)
      expect(mockPrismaService.tenant.findUnique).toHaveBeenCalled()
    })

    it('should return empty object if no context found', async () => {
      mockCacheService.get.mockResolvedValue(null)
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: {},
      })

      const result = await service.getContext(mockTenantId)

      expect(result).toEqual({})
    })

    it('should throw error if tenant not found', async () => {
      mockCacheService.get.mockResolvedValue(null)
      mockPrismaService.tenant.findUnique.mockResolvedValue(null)

      await expect(service.getContext(mockTenantId)).rejects.toThrow(
        BadRequestException,
      )
    })

    it('should coalesce concurrent requests for same tenant', async () => {
      const mockContext = { description: 'Test company' }

      mockCacheService.get.mockResolvedValue(null)
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: mockContext,
      })

      // Make 3 concurrent requests
      const [result1, result2, result3] = await Promise.all([
        service.getContext(mockTenantId),
        service.getContext(mockTenantId),
        service.getContext(mockTenantId),
      ])

      // All should return same result
      expect(result1).toEqual(mockContext)
      expect(result2).toEqual(mockContext)
      expect(result3).toEqual(mockContext)

      // But only 1 DB query should have been made
      expect(mockPrismaService.tenant.findUnique).toHaveBeenCalledTimes(1)
    })
  })

  describe('updateContext', () => {
    it('should update context, increment version, and invalidate cache', async () => {
      const newContext: Partial<CompanyContextDto> = {
        description: 'Updated company',
        industry: 'Software',
      }

      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: {},
        contextVersion: 1,
      })

      mockPrismaService.tenant.update.mockResolvedValue({
        companyContext: newContext,
      })

      const result = await service.updateContext(mockTenantId, newContext)

      expect(mockPrismaService.tenant.update).toHaveBeenCalledWith({
        where: { id: mockTenantId },
        data: {
          companyContext: newContext,
          contextUpdatedAt: expect.any(Date),
          contextVersion: 2,
        },
        select: { companyContext: true },
      })

      // Verify cache invalidation
      expect(mockCacheService.del).toHaveBeenCalledWith(
        `tenant:context:${mockTenantId}`,
      )

      expect(result).toEqual(newContext)
    })

    it('should merge new context with existing context', async () => {
      const existingContext = {
        description: 'Old description',
        industry: 'Tech',
      }

      const newContext = {
        description: 'New description',
      }

      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: existingContext,
        contextVersion: 2,
      })

      mockPrismaService.tenant.update.mockResolvedValue({
        companyContext: { ...existingContext, ...newContext },
      })

      await service.updateContext(mockTenantId, newContext)

      expect(mockPrismaService.tenant.update).toHaveBeenCalledWith({
        where: { id: mockTenantId },
        data: {
          companyContext: { ...existingContext, ...newContext },
          contextUpdatedAt: expect.any(Date),
          contextVersion: 3,
        },
        select: { companyContext: true },
      })
    })

    it('should throw error if validation fails', async () => {
      const invalidContext = {
        description: 'a'.repeat(501), // Exceeds max length
      }

      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: {},
        contextVersion: 1,
      })

      await expect(
        service.updateContext(mockTenantId, invalidContext as any),
      ).rejects.toThrow(BadRequestException)
    })
  })

  describe('updateContextField', () => {
    it('should update a single field atomically and invalidate cache', async () => {
      const newValue = 'Updated Industry'

      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: { industry: 'Old Industry' },
        contextVersion: 1,
      })

      mockPrismaService.tenant.update.mockResolvedValue({
        companyContext: { industry: newValue },
      })

      const result = await service.updateContextField(
        mockTenantId,
        'industry',
        newValue,
      )

      expect(mockPrismaService.tenant.update).toHaveBeenCalledWith({
        where: { id: mockTenantId },
        data: {
          companyContext: { industry: newValue },
          contextUpdatedAt: expect.any(Date),
          contextVersion: 2,
        },
        select: { companyContext: true },
      })

      // Verify cache invalidation
      expect(mockCacheService.del).toHaveBeenCalledWith(
        `tenant:context:${mockTenantId}`,
      )

      expect(result).toEqual({ industry: newValue })
    })

    it('should throw error if field is not allowed', async () => {
      await expect(
        service.updateContextField(
          mockTenantId,
          'invalidField',
          'some value',
        ),
      ).rejects.toThrow(BadRequestException)
    })

    it('should throw error if field value is invalid', async () => {
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: {},
        contextVersion: 1,
      })

      const invalidValue = 'a'.repeat(501) // Exceeds max length for description

      await expect(
        service.updateContextField(
          mockTenantId,
          'description',
          invalidValue,
        ),
      ).rejects.toThrow(BadRequestException)
    })
  })

  describe('resetContext', () => {
    it('should reset context to empty object and invalidate cache', async () => {
      await service.resetContext(mockTenantId)

      expect(mockPrismaService.tenant.update).toHaveBeenCalledWith({
        where: { id: mockTenantId },
        data: {
          companyContext: {},
          contextUpdatedAt: expect.any(Date),
          contextVersion: 1,
        },
      })

      // Verify cache invalidation
      expect(mockCacheService.del).toHaveBeenCalledWith(
        `tenant:context:${mockTenantId}`,
      )
    })
  })

  describe('validateContext', () => {
    it('should validate required fields', async () => {
      const testCases = [
        {
          input: { description: 'a'.repeat(501) },
          shouldError: true,
          field: 'description',
        },
        {
          input: { industry: 'a'.repeat(101) },
          shouldError: true,
          field: 'industry',
        },
        {
          input: { targetCustomers: 'a'.repeat(301) },
          shouldError: true,
          field: 'targetCustomers',
        },
        {
          input: { businessModel: 'a'.repeat(201) },
          shouldError: true,
          field: 'businessModel',
        },
        {
          input: { technicalConstraints: 'a'.repeat(501) },
          shouldError: true,
          field: 'technicalConstraints',
        },
      ]

      for (const testCase of testCases) {
        mockPrismaService.tenant.findUnique.mockResolvedValue({
          companyContext: {},
          contextVersion: 1,
        })

        await expect(
          service.updateContext(mockTenantId, testCase.input as any),
        ).rejects.toThrow(BadRequestException)
      }
    })

    it('should validate array fields', async () => {
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: {},
        contextVersion: 1,
      })

      // Test mainProducts with too many items
      await expect(
        service.updateContext(mockTenantId, {
          mainProducts: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], // 6 items, max 5
        } as any),
      ).rejects.toThrow(BadRequestException)
    })
  })
})
