import { renderHook } from '@testing-library/react';
import { useCompanyContextValidation } from './useCompanyContextValidation';
import { CompanyContext } from '@/types/company-context';

describe('useCompanyContextValidation', () => {
  const validContext: CompanyContext = {
    description: 'Test Company that does amazing things',
    industry: 'Software/SaaS',
    companySize: '1-10',
    mainProducts: ['Product A', 'Product B'],
    targetCustomers: 'Enterprise customers',
    businessModel: 'Subscription-based SaaS',
    strategicGoals: ['Growth', 'Expansion'],
    culturalValues: ['Innovation', 'Collaboration'],
    technicalConstraints: 'Cloud-based infrastructure',
    preferredTone: 'Formal',
    confidentialityLevel: 'Internal',
  };

  describe('Valid Context', () => {
    it('should return no errors for valid context', () => {
      const { result } = renderHook(() => useCompanyContextValidation(validContext));

      expect(result.current.isValid).toBe(true);
      expect(result.current.errors).toEqual({});
    });
  });

  describe('Description Validation', () => {
    it('should require description', () => {
      const context = { ...validContext, description: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.description).toBe('Description is required');
      expect(result.current.isValid).toBe(false);
    });

    it('should validate max length of 500 characters', () => {
      const context = {
        ...validContext,
        description: 'a'.repeat(501),
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.description).toBe(
        'Description must be 500 characters or less'
      );
      expect(result.current.isValid).toBe(false);
    });

    it('should allow 500 character description', () => {
      const context = {
        ...validContext,
        description: 'a'.repeat(500),
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.description).toBeUndefined();
    });
  });

  describe('Industry Validation', () => {
    it('should require industry', () => {
      const context = { ...validContext, industry: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.industry).toBe('Industry is required');
      expect(result.current.isValid).toBe(false);
    });

    it('should validate industry is in enum', () => {
      const context = { ...validContext, industry: 'InvalidIndustry' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.industry).toBe('Please select a valid industry');
      expect(result.current.isValid).toBe(false);
    });
  });

  describe('Company Size Validation', () => {
    it('should require company size', () => {
      const context = { ...validContext, companySize: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.companySize).toBe('Company size is required');
      expect(result.current.isValid).toBe(false);
    });

    it('should validate company size is in enum', () => {
      const context = { ...validContext, companySize: 'InvalidSize' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.companySize).toBe('Please select a valid company size');
      expect(result.current.isValid).toBe(false);
    });
  });

  describe('Main Products Validation', () => {
    it('should require at least one product', () => {
      const context = { ...validContext, mainProducts: [] };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.mainProducts).toBe('At least one product is required');
      expect(result.current.isValid).toBe(false);
    });

    it('should limit to 5 products maximum', () => {
      const context = {
        ...validContext,
        mainProducts: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'],
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.mainProducts).toBe('Maximum 5 products allowed');
      expect(result.current.isValid).toBe(false);
    });

    it('should validate product name length max 100', () => {
      const context = {
        ...validContext,
        mainProducts: ['a'.repeat(101)],
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.mainProducts).toBe('Each product must be 1-100 characters');
      expect(result.current.isValid).toBe(false);
    });

    it('should allow 5 products of valid length', () => {
      const context = {
        ...validContext,
        mainProducts: ['P1', 'P2', 'P3', 'P4', 'P5'],
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.mainProducts).toBeUndefined();
    });
  });

  describe('Target Customers Validation', () => {
    it('should require target customers', () => {
      const context = { ...validContext, targetCustomers: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.targetCustomers).toBe(
        'Target customers description is required'
      );
      expect(result.current.isValid).toBe(false);
    });

    it('should validate max length of 300 characters', () => {
      const context = {
        ...validContext,
        targetCustomers: 'a'.repeat(301),
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.targetCustomers).toBe(
        'Target customers description must be 300 characters or less'
      );
    });
  });

  describe('Business Model Validation', () => {
    it('should require business model', () => {
      const context = { ...validContext, businessModel: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.businessModel).toBe('Business model is required');
      expect(result.current.isValid).toBe(false);
    });

    it('should validate max length of 200 characters', () => {
      const context = {
        ...validContext,
        businessModel: 'a'.repeat(201),
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.businessModel).toBe(
        'Business model must be 200 characters or less'
      );
    });
  });

  describe('Strategic Goals Validation (Optional)', () => {
    it('should allow empty strategic goals', () => {
      const context = { ...validContext, strategicGoals: [] };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.strategicGoals).toBeUndefined();
    });

    it('should limit to 3 strategic goals', () => {
      const context = {
        ...validContext,
        strategicGoals: ['G1', 'G2', 'G3', 'G4'],
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.strategicGoals).toBe(
        'Maximum 3 strategic goals allowed'
      );
    });

    it('should validate no empty goals', () => {
      const context = {
        ...validContext,
        strategicGoals: ['G1', ''],
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.strategicGoals).toBe('Strategic goals cannot be empty');
    });
  });

  describe('Cultural Values Validation (Optional)', () => {
    it('should allow empty cultural values', () => {
      const context = { ...validContext, culturalValues: [] };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.culturalValues).toBeUndefined();
    });

    it('should limit to 5 cultural values', () => {
      const context = {
        ...validContext,
        culturalValues: ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.culturalValues).toBe(
        'Maximum 5 cultural values allowed'
      );
    });
  });

  describe('Technical Constraints Validation (Optional)', () => {
    it('should allow empty technical constraints', () => {
      const context = { ...validContext, technicalConstraints: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.technicalConstraints).toBeUndefined();
    });

    it('should validate max length of 500 characters', () => {
      const context = {
        ...validContext,
        technicalConstraints: 'a'.repeat(501),
      };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.technicalConstraints).toBe(
        'Technical constraints must be 500 characters or less'
      );
    });
  });

  describe('Preferred Tone Validation (Optional)', () => {
    it('should allow empty preferred tone', () => {
      const context = { ...validContext, preferredTone: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.preferredTone).toBeUndefined();
    });

    it('should validate tone is in enum when provided', () => {
      const context = { ...validContext, preferredTone: 'InvalidTone' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.preferredTone).toBe('Please select a valid tone');
    });

    it('should accept valid tone values', () => {
      const context = { ...validContext, preferredTone: 'Casual' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.preferredTone).toBeUndefined();
    });
  });

  describe('Confidentiality Level Validation', () => {
    it('should require confidentiality level', () => {
      const context = { ...validContext, confidentialityLevel: '' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.confidentialityLevel).toBe(
        'Confidentiality level is required'
      );
      expect(result.current.isValid).toBe(false);
    });

    it('should validate confidentiality level is in enum', () => {
      const context = { ...validContext, confidentialityLevel: 'InvalidLevel' };
      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(result.current.errors.confidentialityLevel).toBe(
        'Please select a valid confidentiality level'
      );
    });
  });

  describe('Multiple Errors', () => {
    it('should return all errors for completely invalid context', () => {
      const context: CompanyContext = {
        description: '',
        industry: '',
        companySize: '',
        mainProducts: [],
        targetCustomers: '',
        businessModel: '',
        strategicGoals: [],
        culturalValues: [],
        technicalConstraints: '',
        preferredTone: '',
        confidentialityLevel: '',
      };

      const { result } = renderHook(() => useCompanyContextValidation(context));

      expect(Object.keys(result.current.errors).length).toBeGreaterThan(5);
      expect(result.current.isValid).toBe(false);
    });
  });

  describe('Memoization', () => {
    it('should memoize results and not recompute on same input', () => {
      const { result, rerender } = renderHook(
        ({ context }) => useCompanyContextValidation(context),
        { initialProps: { context: validContext } }
      );

      const firstResult = result.current;

      rerender({ context: validContext });

      const secondResult = result.current;

      // Should return the same object reference due to memoization
      expect(firstResult).toBe(secondResult);
    });
  });
});
