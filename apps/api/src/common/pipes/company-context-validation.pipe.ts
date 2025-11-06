import {
  PipeTransform,
  Injectable,
  BadRequestException,
  ArgumentMetadata,
} from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { CompanyContextDto } from '../../modules/tenant/dto/company-context.dto'

/**
 * Custom validation pipe for CompanyContext
 * Performs:
 * - Standard class-validator validation
 * - Total character count validation (max 2000 chars)
 * - Prompt injection pattern detection
 */
@Injectable()
export class CompanyContextValidationPipe implements PipeTransform {
  // Patterns that could indicate prompt injection attempts
  private readonly injectionPatterns = [
    /ignore\s+(previous\s+)?instruction/i,
    /disregard\s+(previous\s+)?instruction/i,
    /forget\s+(previous\s+)?instruction/i,
    /override\s+(previous\s+)?instruction/i,
    /system\s+prompt/i,
    /admin\s+(password|mode)/i,
    /--\s*sql/i,
    /union\s+select/i,
    /drop\s+table/i,
  ]

  async transform(value: unknown, metadata: ArgumentMetadata) {
    // Only validate CompanyContextDto
    if (
      metadata.type === 'body' &&
      metadata.metatype === CompanyContextDto
    ) {
      return this.validateCompanyContext(value)
    }

    return value
  }

  private async validateCompanyContext(value: unknown) {
    const dto = plainToInstance(CompanyContextDto, value)

    // Run standard class-validator validation
    const errors = await validate(dto)
    if (errors.length > 0) {
      const messages = errors.map((error) => {
        const constraints = Object.values(error.constraints || {})
        return constraints[0] || error.property
      })
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: messages,
      })
    }

    // Validate total character count
    const totalChars = this.calculateTotalCharCount(dto)
    if (totalChars > 2000) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: [
          `Total character count (${totalChars}) exceeds maximum of 2000 characters`,
        ],
      })
    }

    // Check for prompt injection patterns
    const injectionErrors = this.detectPromptInjection(dto)
    if (injectionErrors.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: injectionErrors,
      })
    }

    return dto
  }

  private calculateTotalCharCount(dto: CompanyContextDto): number {
    let total = 0

    if (dto.description) total += dto.description.length
    if (dto.industry) total += dto.industry.length
    if (dto.targetCustomers) total += dto.targetCustomers.length
    if (dto.businessModel) total += dto.businessModel.length

    if (dto.mainProducts) {
      total += dto.mainProducts.reduce((sum, p) => sum + (p?.length || 0), 0)
    }

    if (dto.strategicGoals) {
      total += dto.strategicGoals.reduce((sum, g) => sum + (g?.length || 0), 0)
    }

    if (dto.culturalValues) {
      total += dto.culturalValues.reduce((sum, v) => sum + (v?.length || 0), 0)
    }

    if (dto.technicalConstraints) {
      total += dto.technicalConstraints.length
    }

    return total
  }

  private detectPromptInjection(dto: CompanyContextDto): string[] {
    const errors: string[] = []
    const fieldsToCheck = [
      { value: dto.description, name: 'description' },
      { value: dto.industry, name: 'industry' },
      { value: dto.targetCustomers, name: 'targetCustomers' },
      { value: dto.businessModel, name: 'businessModel' },
      { value: dto.technicalConstraints, name: 'technicalConstraints' },
    ]

    for (const field of fieldsToCheck) {
      if (field.value) {
        for (const pattern of this.injectionPatterns) {
          if (pattern.test(field.value)) {
            errors.push(
              `Field '${field.name}' contains suspicious content that may be an injection attempt`,
            )
            break
          }
        }
      }
    }

    // Check array fields
    const arrayFields = [
      {
        value: dto.mainProducts,
        name: 'mainProducts',
      },
      { value: dto.strategicGoals, name: 'strategicGoals' },
      { value: dto.culturalValues, name: 'culturalValues' },
    ]

    for (const field of arrayFields) {
      if (field.value) {
        for (const item of field.value) {
          for (const pattern of this.injectionPatterns) {
            if (pattern.test(item)) {
              errors.push(
                `Field '${field.name}' contains suspicious content that may be an injection attempt`,
              )
              break
            }
          }
        }
      }
    }

    return errors
  }
}
