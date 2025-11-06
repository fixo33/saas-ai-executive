import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException } from '@nestjs/common'
import { TenantContextService } from './tenant-context.service'
import { PrismaService } from '../../../prisma/prisma.service'
import {
  CompanyContextDto,
  CompanySizeEnum,
  PreferredToneEnum,
  ConfidentialityLevelEnum,
} from '../dto/company-context.dto'

describe('TenantContextService', () => {
  let service: TenantContextService
  let prisma: PrismaService

  const mockTenantId = 'test-tenant-id'

  const mockPrismaService = {
    tenant: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantContextService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile()

    service = module.get<TenantContextService>(TenantContextService)
    prisma = module.get<PrismaService>(PrismaService)

    jest.clearAllMocks()
  })

  describe('getContext', () => {
    it('should retrieve company context from database', async () => {
      const mockContext = {
        description: 'Test company',
        industry: 'Technology',
        companySize: CompanySizeEnum.SMALL,
      }

      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: mockContext,
      })

      const result = await service.getContext(mockTenantId)

      expect(result).toEqual(mockContext)
      expect(mockPrismaService.tenant.findUnique).toHaveBeenCalledWith({
        where: { id: mockTenantId },
        select: { companyContext: true },
      })
    })

    it('should return empty object if no context found', async () => {
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        companyContext: {},
      })

      const result = await service.getContext(mockTenantId)

      expect(result).toEqual({})
    })

    it('should throw error if tenant not found', async () => {
      mockPrismaService.tenant.findUnique.mockResolvedValue(null)

      await expect(service.getContext(mockTenantId)).rejects.toThrow(
        BadRequestException,
      )
    })
  })

  describe('updateContext', () => {
    it('should update context and increment version', async () => {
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
    it('should update a single field atomically', async () => {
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
    it('should reset context to empty object', async () => {
      await service.resetContext(mockTenantId)

      expect(mockPrismaService.tenant.update).toHaveBeenCalledWith({
        where: { id: mockTenantId },
        data: {
          companyContext: {},
          contextUpdatedAt: expect.any(Date),
          contextVersion: 1,
        },
      })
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
