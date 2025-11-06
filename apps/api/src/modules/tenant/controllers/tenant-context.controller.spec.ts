import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException, ForbiddenException } from '@nestjs/common'
import { TenantContextController } from './tenant-context.controller'
import { TenantContextService } from '../services/tenant-context.service'
import {
  CompanyContextDto,
  CompanySizeEnum,
  ConfidentialityLevelEnum,
} from '../dto/company-context.dto'

describe('TenantContextController', () => {
  let controller: TenantContextController
  let service: TenantContextService

  const mockUser = {
    userId: 'user-1',
    tenantId: 'tenant-1',
    email: 'user@example.com',
  }

  const mockTenantContextService = {
    getContext: jest.fn(),
    updateContext: jest.fn(),
    updateContextField: jest.fn(),
    resetContext: jest.fn(),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TenantContextController],
      providers: [
        {
          provide: TenantContextService,
          useValue: mockTenantContextService,
        },
      ],
    }).compile()

    controller = module.get<TenantContextController>(
      TenantContextController,
    )
    service = module.get<TenantContextService>(TenantContextService)

    jest.clearAllMocks()
  })

  describe('getContext', () => {
    it('should retrieve context for authenticated user', async () => {
      const mockContext = {
        description: 'Test company',
        industry: 'Technology',
        companySize: CompanySizeEnum.SMALL,
      }

      mockTenantContextService.getContext.mockResolvedValue(mockContext)

      const result = await controller.getContext(mockUser)

      expect(result).toEqual(mockContext)
      expect(mockTenantContextService.getContext).toHaveBeenCalledWith(
        'tenant-1',
      )
    })

    it('should return empty object if no context set', async () => {
      mockTenantContextService.getContext.mockResolvedValue({})

      const result = await controller.getContext(mockUser)

      expect(result).toEqual({})
    })
  })

  describe('createOrUpdateContext', () => {
    it('should create or update context for authenticated user', async () => {
      const contextData: CompanyContextDto = {
        description: 'A tech startup',
        industry: 'Software',
        companySize: CompanySizeEnum.SMALL,
        mainProducts: ['Product A', 'Product B'],
        targetCustomers: 'Enterprise customers',
        businessModel: 'B2B SaaS',
      }

      const updatedContext = { ...contextData }
      mockTenantContextService.updateContext.mockResolvedValue(
        updatedContext,
      )

      const result = await controller.createOrUpdateContext(
        contextData,
        mockUser,
      )

      expect(result).toEqual(updatedContext)
      expect(mockTenantContextService.updateContext).toHaveBeenCalledWith(
        'tenant-1',
        contextData,
      )
    })

    it('should call service with partial context data', async () => {
      const partialContext: Partial<CompanyContextDto> = {
        description: 'Updated description',
      }

      mockTenantContextService.updateContext.mockResolvedValue(
        partialContext,
      )

      const result = await controller.createOrUpdateContext(
        partialContext as CompanyContextDto,
        mockUser,
      )

      expect(result).toEqual(partialContext)
      expect(mockTenantContextService.updateContext).toHaveBeenCalledWith(
        'tenant-1',
        partialContext,
      )
    })
  })

  describe('updateContextField', () => {
    it('should update a single context field', async () => {
      const updateDto = {
        field: 'industry',
        value: 'Finance',
      }

      const updatedContext = { industry: 'Finance' }
      mockTenantContextService.updateContextField.mockResolvedValue(
        updatedContext,
      )

      const result = await controller.updateContextField(
        mockUser,
        updateDto,
      )

      expect(result).toEqual(updatedContext)
      expect(
        mockTenantContextService.updateContextField,
      ).toHaveBeenCalledWith('tenant-1', 'industry', 'Finance')
    })

    it('should throw error if field or value is missing', async () => {
      const invalidUpdateDto = {
        field: 'industry',
        value: undefined,
      }

      await expect(
        controller.updateContextField(mockUser, invalidUpdateDto as any),
      ).rejects.toThrow(BadRequestException)
    })

    it('should throw error if field is not provided', async () => {
      const invalidUpdateDto = {
        field: '',
        value: 'Finance',
      }

      await expect(
        controller.updateContextField(mockUser, invalidUpdateDto as any),
      ).rejects.toThrow(BadRequestException)
    })

    it('should handle array field updates', async () => {
      const updateDto = {
        field: 'mainProducts',
        value: ['Product A', 'Product B', 'Product C'],
      }

      const updatedContext = { mainProducts: updateDto.value }
      mockTenantContextService.updateContextField.mockResolvedValue(
        updatedContext,
      )

      const result = await controller.updateContextField(
        mockUser,
        updateDto,
      )

      expect(result).toEqual(updatedContext)
      expect(
        mockTenantContextService.updateContextField,
      ).toHaveBeenCalledWith('tenant-1', 'mainProducts', updateDto.value)
    })
  })

  describe('resetContext', () => {
    it('should reset context for authenticated user', async () => {
      mockTenantContextService.resetContext.mockResolvedValue(undefined)

      await controller.resetContext(mockUser)

      expect(mockTenantContextService.resetContext).toHaveBeenCalledWith(
        'tenant-1',
      )
    })

    it('should return 204 No Content', async () => {
      mockTenantContextService.resetContext.mockResolvedValue(undefined)

      const result = await controller.resetContext(mockUser)

      expect(result).toBeUndefined()
    })
  })

  describe('integration', () => {
    it('should handle full CRUD lifecycle', async () => {
      // POST - Create
      const createData: CompanyContextDto = {
        description: 'Test company',
        industry: 'Tech',
        companySize: CompanySizeEnum.SMALL,
        mainProducts: ['Product'],
        targetCustomers: 'Enterprises',
        businessModel: 'B2B',
      }

      mockTenantContextService.updateContext.mockResolvedValue(createData)
      const created = await controller.createOrUpdateContext(
        createData,
        mockUser,
      )
      expect(created).toEqual(createData)

      // GET - Retrieve
      mockTenantContextService.getContext.mockResolvedValue(createData)
      const retrieved = await controller.getContext(mockUser)
      expect(retrieved).toEqual(createData)

      // PATCH - Update single field
      const updated = { ...createData, industry: 'Finance' }
      mockTenantContextService.updateContextField.mockResolvedValue(updated)
      const patched = await controller.updateContextField(mockUser, {
        field: 'industry',
        value: 'Finance',
      })
      expect(patched).toEqual(updated)

      // DELETE - Reset
      mockTenantContextService.resetContext.mockResolvedValue(undefined)
      await controller.resetContext(mockUser)
      expect(mockTenantContextService.resetContext).toHaveBeenCalled()
    })
  })
})
