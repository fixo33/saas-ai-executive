/**
 * Company Context Types
 * Defines all types for company context management across the tenant
 */

export interface CompanyContext {
  /** Brief description of what the company does */
  description: string;
  /** Industry classification */
  industry: string;
  /** Company size bracket */
  companySize: string;
  /** Main products or services (1-5 items) */
  mainProducts: string[];
  /** Target customer segment description */
  targetCustomers: string;
  /** Business model description */
  businessModel: string;
  /** Strategic goals (optional, 0-3 items) */
  strategicGoals?: string[];
  /** Cultural values (optional, 0-5 items) */
  culturalValues?: string[];
  /** Technical constraints or requirements (optional) */
  technicalConstraints?: string;
  /** Preferred tone for AI responses (optional) */
  preferredTone?: string;
  /** Confidentiality level of the context */
  confidentialityLevel: string;
  /** Timestamp of last update */
  updatedAt?: string;
  /** Timestamp of creation */
  createdAt?: string;
}

/**
 * Industry options for company classification
 */
export const INDUSTRIES = [
  "Software/SaaS",
  "Fintech",
  "MarTech",
  "E-commerce",
  "Healthcare",
  "Education",
  "Manufacturing",
  "Retail",
  "Logistics",
  "Telecommunications",
  "Media & Entertainment",
  "Travel & Hospitality",
  "Real Estate",
  "Energy",
  "Other",
] as const;

export type Industry = (typeof INDUSTRIES)[number];

/**
 * Company size brackets
 */
export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;

export type CompanySize = (typeof COMPANY_SIZES)[number];

/**
 * Business model options
 */
export const BUSINESS_MODELS = [
  "Subscription",
  "Freemium",
  "Marketplace",
  "Advertising",
  "Licensing",
  "Consulting",
  "Product Sales",
  "Hybrid",
] as const;

export type BusinessModel = (typeof BUSINESS_MODELS)[number];

/**
 * Tone preferences for AI responses
 */
export const TONES = ["Formal", "Casual", "Technical", "Creative", "Professional"] as const;

export type Tone = (typeof TONES)[number];

/**
 * Confidentiality levels for context data
 */
export const CONFIDENTIALITY_LEVELS = ["Public", "Internal", "Confidential"] as const;

export type ConfidentialityLevel = (typeof CONFIDENTIALITY_LEVELS)[number];

/**
 * Type guard to check if a value is a valid Industry
 */
export const isValidIndustry = (value: unknown): value is Industry => {
  return INDUSTRIES.includes(value as Industry);
};

/**
 * Type guard to check if a value is a valid CompanySize
 */
export const isValidCompanySize = (value: unknown): value is CompanySize => {
  return COMPANY_SIZES.includes(value as CompanySize);
};

/**
 * Type guard to check if a value is a valid BusinessModel
 */
export const isValidBusinessModel = (value: unknown): value is BusinessModel => {
  return BUSINESS_MODELS.includes(value as BusinessModel);
};

/**
 * Type guard to check if a value is a valid Tone
 */
export const isValidTone = (value: unknown): value is Tone => {
  return TONES.includes(value as Tone);
};

/**
 * Type guard to check if a value is a valid ConfidentialityLevel
 */
export const isValidConfidentialityLevel = (value: unknown): value is ConfidentialityLevel => {
  return CONFIDENTIALITY_LEVELS.includes(value as ConfidentialityLevel);
};
