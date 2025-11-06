import { useMemo } from 'react';
import {
  CompanyContext,
  INDUSTRIES,
  COMPANY_SIZES,
  BUSINESS_MODELS,
  TONES,
  CONFIDENTIALITY_LEVELS,
  isValidIndustry,
  isValidCompanySize,
  isValidBusinessModel,
  isValidTone,
  isValidConfidentialityLevel,
} from '@/types/company-context';

/**
 * Validation result type
 */
export interface ValidationResult {
  errors: Record<string, string>;
  isValid: boolean;
}

/**
 * Hook for validating company context form fields
 * Provides synchronous validation with detailed error messages
 */
export function useCompanyContextValidation(context: CompanyContext): ValidationResult {
  return useMemo(() => {
    const errors: Record<string, string> = {};

    // Validate description
    if (!context.description || context.description.trim() === '') {
      errors.description = 'Description is required';
    } else if (context.description.length > 500) {
      errors.description = 'Description must be 500 characters or less';
    }

    // Validate industry
    if (!context.industry || context.industry.trim() === '') {
      errors.industry = 'Industry is required';
    } else if (!isValidIndustry(context.industry)) {
      errors.industry = 'Please select a valid industry';
    }

    // Validate companySize
    if (!context.companySize || context.companySize.trim() === '') {
      errors.companySize = 'Company size is required';
    } else if (!isValidCompanySize(context.companySize)) {
      errors.companySize = 'Please select a valid company size';
    }

    // Validate mainProducts
    if (!context.mainProducts || context.mainProducts.length === 0) {
      errors.mainProducts = 'At least one product is required';
    } else if (context.mainProducts.length > 5) {
      errors.mainProducts = 'Maximum 5 products allowed';
    } else {
      // Validate each product
      const invalidProduct = context.mainProducts.find((product) => {
        return !product || product.trim() === '' || product.length > 100;
      });
      if (invalidProduct) {
        errors.mainProducts = 'Each product must be 1-100 characters';
      }
    }

    // Validate targetCustomers
    if (!context.targetCustomers || context.targetCustomers.trim() === '') {
      errors.targetCustomers = 'Target customers description is required';
    } else if (context.targetCustomers.length > 300) {
      errors.targetCustomers = 'Target customers description must be 300 characters or less';
    }

    // Validate businessModel
    if (!context.businessModel || context.businessModel.trim() === '') {
      errors.businessModel = 'Business model is required';
    } else if (context.businessModel.length > 200) {
      errors.businessModel = 'Business model must be 200 characters or less';
    }

    // Validate strategicGoals (optional)
    if (context.strategicGoals && context.strategicGoals.length > 0) {
      if (context.strategicGoals.length > 3) {
        errors.strategicGoals = 'Maximum 3 strategic goals allowed';
      } else {
        const invalidGoal = context.strategicGoals.find((goal) => {
          return !goal || goal.trim() === '';
        });
        if (invalidGoal !== undefined) {
          errors.strategicGoals = 'Strategic goals cannot be empty';
        }
      }
    }

    // Validate culturalValues (optional)
    if (context.culturalValues && context.culturalValues.length > 0) {
      if (context.culturalValues.length > 5) {
        errors.culturalValues = 'Maximum 5 cultural values allowed';
      } else {
        const invalidValue = context.culturalValues.find((value) => {
          return !value || value.trim() === '';
        });
        if (invalidValue !== undefined) {
          errors.culturalValues = 'Cultural values cannot be empty';
        }
      }
    }

    // Validate technicalConstraints (optional)
    if (context.technicalConstraints && context.technicalConstraints.length > 500) {
      errors.technicalConstraints = 'Technical constraints must be 500 characters or less';
    }

    // Validate preferredTone (optional)
    if (context.preferredTone && context.preferredTone.trim() !== '') {
      if (!isValidTone(context.preferredTone)) {
        errors.preferredTone = 'Please select a valid tone';
      }
    }

    // Validate confidentialityLevel
    if (!context.confidentialityLevel || context.confidentialityLevel.trim() === '') {
      errors.confidentialityLevel = 'Confidentiality level is required';
    } else if (!isValidConfidentialityLevel(context.confidentialityLevel)) {
      errors.confidentialityLevel = 'Please select a valid confidentiality level';
    }

    return {
      errors,
      isValid: Object.keys(errors).length === 0,
    };
  }, [context]);
}
