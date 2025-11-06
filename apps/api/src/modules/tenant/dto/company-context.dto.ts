import {
  IsString,
  IsEnum,
  IsArray,
  IsOptional,
  MaxLength,
  MinLength,
  ArrayMaxSize,
  ValidateNested,
  IsNotEmpty,
} from 'class-validator'
import { Type } from 'class-transformer'

export enum CompanySizeEnum {
  VERY_SMALL = '1-10',
  SMALL = '11-50',
  MEDIUM = '51-200',
  LARGE = '201-1000',
  ENTERPRISE = '1000+',
}

export enum PreferredToneEnum {
  FORMAL = 'formal',
  CASUAL = 'casual',
  TECHNICAL = 'technical',
}

export enum ConfidentialityLevelEnum {
  PUBLIC = 'public',
  INTERNAL = 'internal',
  CONFIDENTIAL = 'confidential',
}

export class CompanyContextDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(500)
  @MinLength(1)
  description: string

  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  @MinLength(1)
  industry: string

  @IsNotEmpty()
  @IsEnum(CompanySizeEnum)
  companySize: CompanySizeEnum

  @IsNotEmpty()
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  @MinLength(1, { each: true })
  mainProducts: string[]

  @IsNotEmpty()
  @IsString()
  @MaxLength(300)
  @MinLength(1)
  targetCustomers: string

  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  @MinLength(1)
  businessModel: string

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  strategicGoals?: string[]

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  culturalValues?: string[]

  @IsOptional()
  @IsString()
  @MaxLength(500)
  technicalConstraints?: string

  @IsOptional()
  @IsEnum(PreferredToneEnum)
  preferredTone?: PreferredToneEnum

  @IsOptional()
  @IsEnum(ConfidentialityLevelEnum)
  confidentialityLevel?: ConfidentialityLevelEnum = ConfidentialityLevelEnum.PUBLIC
}

/**
 * DTO for partial updates to company context
 * Used for PATCH requests that update a single field
 */
export class UpdateCompanyContextFieldDto {
  @IsNotEmpty()
  @IsString()
  field: string

  @IsNotEmpty()
  value: unknown
}

/**
 * Response DTO for company context retrieval
 */
export class CompanyContextResponseDto {
  description?: string
  industry?: string
  companySize?: CompanySizeEnum
  mainProducts?: string[]
  targetCustomers?: string
  businessModel?: string
  strategicGoals?: string[]
  culturalValues?: string[]
  technicalConstraints?: string
  preferredTone?: PreferredToneEnum
  confidentialityLevel?: ConfidentialityLevelEnum
}
