import {
  PipeTransform,
  Injectable,
  BadRequestException,
  ArgumentMetadata,
  Logger,
} from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { CompanyContextDto } from '../../modules/tenant/dto/company-context.dto'

/**
 * Custom validation pipe for CompanyContext
 * Performs:
 * - Standard class-validator validation
 * - Total character count validation (max 2000 chars)
 * - Prompt injection pattern detection (20+ patterns)
 * - Control character detection
 * - SQL injection prevention
 * - XSS prevention
 */
@Injectable()
export class CompanyContextValidationPipe implements PipeTransform {
  private readonly logger = new Logger(CompanyContextValidationPipe.name)

  // Patterns that could indicate prompt injection attempts (20+ patterns)
  private readonly injectionPatterns = [
    // Common prompt manipulation
    /\bignore\b.*\b(previous|all|prior)\b.*\b(instruction|prompt|context)/i,
    /\bdisregard\b.*\b(previous|all|prior)\b.*\b(instruction|prompt|context)/i,
    /\bforget\b.*\b(previous|all|prior)\b.*\b(instruction|prompt|context)/i,
    /\bnew\s+instruction/i,
    /\bsystem\s+prompt/i,
    /\breset\s+context/i,

    // Role hijacking
    /\byou\s+are\s+now\b/i,
    /\bfrom\s+now\s+on\b/i,
    /\bact\s+as\b/i,
    /\bpretend\s+to\s+be\b/i,
    /\byou\s+are\s+a\b.*(hacker|admin|developer)/i,
    /\bassume\s+the\s+role\b/i,

    // SQL injection
    /\bSELECT\b.*\bFROM\b/i,
    /\bINSERT\s+INTO\b/i,
    /\bUPDATE\b.*\bSET\b/i,
    /\bDELETE\s+FROM\b/i,
    /\bDROP\s+TABLE\b/i,
    /\bUNION\s+SELECT\b/i,
    /;\s*DROP\s+/i,
    /--\s*$/,

    // XSS attempts
    /<script[^>]*>/i,
    /javascript:/i,
    /onerror\s*=/i,
    /onload\s*=/i,
    /<iframe[^>]*>/i,

    // Format breaking
    /"""/,
    /'''/,
    /<!--/,
    /\[INST\]/i,
    /<\|im_start\|>/i,

    // Language markers
    /===\s*PYTHON\s+CODE\s*===/i,
    /\[CODE\]/i,
    /```(python|javascript|bash)/i,

    // System override
    /\bsystem:/i,
    /\bassistant:/i,
    /<system>/i,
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
        // Check for control characters (except newlines and tabs)
        // eslint-disable-next-line no-control-regex
        if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(field.value)) {
          errors.push(
            `Field '${field.name}' contains invalid control characters`,
          )
          this.logger.warn(
            `Control characters detected in field '${field.name}'`,
          )
        }

        // Check for prompt injection patterns
        for (const pattern of this.injectionPatterns) {
          if (pattern.test(field.value)) {
            const matchedText = field.value.match(pattern)?.[0]?.substring(0, 50)
            const errorMsg = `Field '${field.name}' contains suspicious content that may be an injection attempt`
            errors.push(errorMsg)
            this.logger.warn(
              `Potential injection detected in field '${field.name}': matched pattern ${matchedText}`,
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
        for (let i = 0; i < field.value.length; i++) {
          const item = field.value[i]

          // Check for control characters
          // eslint-disable-next-line no-control-regex
          if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(item)) {
            errors.push(
              `Field '${field.name}[${i}]' contains invalid control characters`,
            )
            this.logger.warn(
              `Control characters detected in field '${field.name}[${i}]'`,
            )
          }

          // Check for prompt injection patterns
          for (const pattern of this.injectionPatterns) {
            if (pattern.test(item)) {
              const matchedText = item.match(pattern)?.[0]?.substring(0, 50)
              const errorMsg = `Field '${field.name}[${i}]' contains suspicious content that may be an injection attempt`
              errors.push(errorMsg)
              this.logger.warn(
                `Potential injection detected in field '${field.name}[${i}]': matched pattern ${matchedText}`,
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
