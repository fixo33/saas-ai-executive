import { renderHook, act } from '@testing-library/react';
import { useCompanyContextStore } from './company-context.store';
import * as contextService from '@/services/api/tenant-context.service';

// Mock the API service
jest.mock('@/services/api/tenant-context.service');

describe('useCompanyContextStore', () => {
  const mockContext = {
    description: 'Test Company',
    industry: 'Software/SaaS',
    companySize: '1-10',
    mainProducts: ['Product A'],
    targetCustomers: 'Enterprise',
    businessModel: 'Subscription',
    strategicGoals: [],
    culturalValues: [],
    technicalConstraints: '',
    preferredTone: 'Formal',
    confidentialityLevel: 'Internal',
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Mock localStorage
    global.localStorage = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn(),
      clear: jest.fn(),
      length: 0,
      key: jest.fn(),
    } as any;
  });

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      expect(result.current.context.description).toBe('');
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isSaving).toBe(false);
      expect(result.current.isDraft).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.lastSavedAt).toBeNull();
      expect(result.current.validationErrors).toEqual({});
    });
  });

  describe('setContext Action', () => {
    it('should update context field and mark as draft', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      act(() => {
        result.current.setContext('description', 'Updated Description');
      });

      expect(result.current.context.description).toBe('Updated Description');
      expect(result.current.isDraft).toBe(true);
    });

    it('should save draft to localStorage', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      act(() => {
        result.current.setContext('description', 'Draft Description');
      });

      expect(global.localStorage.setItem).toHaveBeenCalled();
    });

    it('should clear error when setting context', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      // First set an error
      act(() => {
        result.current.setError('Test error');
      });
      expect(result.current.error).toBe('Test error');

      // Then update context
      act(() => {
        result.current.setContext('description', 'New Description');
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('fetchContext Action', () => {
    it('should fetch context from API and set state', async () => {
      (contextService.getContext as jest.Mock).mockResolvedValue(mockContext);

      const { result } = renderHook(() => useCompanyContextStore());

      await act(async () => {
        await result.current.fetchContext();
      });

      expect(result.current.context).toEqual(expect.objectContaining(mockContext));
      expect(result.current.originalContext).toEqual(
        expect.objectContaining(mockContext)
      );
      expect(result.current.isLoading).toBe(false);
    });

    it('should use localStorage draft if available', async () => {
      const draftContext = { ...mockContext, description: 'Draft Version' };
      (global.localStorage.getItem as jest.Mock).mockReturnValue(
        JSON.stringify(draftContext)
      );
      (contextService.getContext as jest.Mock).mockResolvedValue(mockContext);

      const { result } = renderHook(() => useCompanyContextStore());

      await act(async () => {
        await result.current.fetchContext();
      });

      expect(result.current.context.description).toBe('Draft Version');
      expect(result.current.originalContext.description).toBe('Test Company');
      expect(result.current.isDraft).toBe(true);
    });

    it('should handle fetch error', async () => {
      const error = new Error('API Error');
      (contextService.getContext as jest.Mock).mockRejectedValue(error);

      const { result } = renderHook(() => useCompanyContextStore());

      await act(async () => {
        await expect(result.current.fetchContext()).rejects.toThrow('API Error');
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBe('API Error');
    });
  });

  describe('saveContext Action', () => {
    it('should save context and update state', async () => {
      (contextService.updateContext as jest.Mock).mockResolvedValue(mockContext);

      const { result } = renderHook(() => useCompanyContextStore());

      // First set context
      act(() => {
        result.current.setContext('description', 'Updated Description');
      });

      // Then save
      await act(async () => {
        await result.current.saveContext();
      });

      expect(contextService.updateContext).toHaveBeenCalled();
      expect(result.current.isDraft).toBe(false);
      expect(result.current.isSaving).toBe(false);
      expect(result.current.lastSavedAt).not.toBeNull();
    });

    it('should clear localStorage draft on successful save', async () => {
      (contextService.updateContext as jest.Mock).mockResolvedValue(mockContext);

      const { result } = renderHook(() => useCompanyContextStore());

      await act(async () => {
        await result.current.saveContext();
      });

      expect(global.localStorage.removeItem).toHaveBeenCalledWith(
        'company_context_draft'
      );
    });

    it('should handle save error', async () => {
      (contextService.updateContext as jest.Mock).mockRejectedValue(
        new Error('Save failed')
      );

      const { result } = renderHook(() => useCompanyContextStore());

      act(() => {
        result.current.setContext('description', 'Test');
      });

      await act(async () => {
        await expect(result.current.saveContext()).rejects.toThrow('Save failed');
      });

      expect(result.current.isSaving).toBe(false);
      expect(result.current.error).toBe('Save failed');
    });

    it('should not save if no changes', async () => {
      const { result } = renderHook(() => useCompanyContextStore());

      await act(async () => {
        await result.current.saveContext();
      });

      expect(contextService.updateContext).not.toHaveBeenCalled();
    });
  });

  describe('resetContext Action', () => {
    it('should reset context to default', async () => {
      (contextService.resetContext as jest.Mock).mockResolvedValue(undefined);

      const { result } = renderHook(() => useCompanyContextStore());

      // First set some context
      act(() => {
        result.current.setContext('description', 'Some Description');
      });

      // Then reset
      await act(async () => {
        await result.current.resetContext();
      });

      expect(result.current.context.description).toBe('');
      expect(result.current.isDraft).toBe(false);
      expect(result.current.lastSavedAt).not.toBeNull();
    });

    it('should clear localStorage draft on reset', async () => {
      (contextService.resetContext as jest.Mock).mockResolvedValue(undefined);

      const { result } = renderHook(() => useCompanyContextStore());

      await act(async () => {
        await result.current.resetContext();
      });

      expect(global.localStorage.removeItem).toHaveBeenCalledWith(
        'company_context_draft'
      );
    });

    it('should handle reset error', async () => {
      (contextService.resetContext as jest.Mock).mockRejectedValue(
        new Error('Reset failed')
      );

      const { result } = renderHook(() => useCompanyContextStore());

      await act(async () => {
        await expect(result.current.resetContext()).rejects.toThrow('Reset failed');
      });

      expect(result.current.error).toBe('Reset failed');
    });
  });

  describe('Computed Properties', () => {
    it('hasChanges should return true when context differs from original', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      expect(result.current.hasChanges()).toBe(false);

      act(() => {
        result.current.setContext('description', 'Different');
      });

      expect(result.current.hasChanges()).toBe(true);
    });

    it('isValid should return false when validation errors exist', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      expect(result.current.isValid()).toBe(true);

      act(() => {
        result.current.setValidationErrors({ description: 'Required' });
      });

      expect(result.current.isValid()).toBe(false);
    });

    it('canSubmit should return true only when all conditions are met', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      // No changes, so canSubmit should be false
      expect(result.current.canSubmit()).toBe(false);

      // Make changes
      act(() => {
        result.current.setContext('description', 'Different');
      });

      // Now hasChanges = true, isValid = true, isSaving = false
      expect(result.current.canSubmit()).toBe(true);

      // Set validation error
      act(() => {
        result.current.setValidationErrors({ description: 'Required' });
      });

      // Now isValid = false, so canSubmit should be false
      expect(result.current.canSubmit()).toBe(false);
    });
  });

  describe('setSaving and setError Actions', () => {
    it('should update isSaving state', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      expect(result.current.isSaving).toBe(false);

      act(() => {
        result.current.setSaving(true);
      });

      expect(result.current.isSaving).toBe(true);
    });

    it('should update error state', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      expect(result.current.error).toBeNull();

      act(() => {
        result.current.setError('Test error');
      });

      expect(result.current.error).toBe('Test error');

      act(() => {
        result.current.setError(null);
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('clearDraft Action', () => {
    it('should set isDraft to false', () => {
      const { result } = renderHook(() => useCompanyContextStore());

      act(() => {
        result.current.setContext('description', 'Test');
      });

      expect(result.current.isDraft).toBe(true);

      act(() => {
        result.current.clearDraft();
      });

      expect(result.current.isDraft).toBe(false);
    });
  });
});
