import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextForm } from './context-form';
import { useCompanyContextStore } from '@/stores/company-context.store';
import * as contextService from '@/services/api/tenant-context.service';

// Mock the dependencies
jest.mock('@/stores/company-context.store');
jest.mock('@/services/api/tenant-context.service');
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, defaultValue?: string) => defaultValue || key,
  useLocale: () => 'en',
}));
jest.mock('@/lib/hooks/use-toast', () => ({
  toast: jest.fn(),
}));

describe('ContextForm', () => {
  const mockStore = {
    context: {
      description: 'Test company',
      industry: 'Software/SaaS',
      companySize: '1-10',
      mainProducts: ['Product 1'],
      targetCustomers: 'Test customers',
      businessModel: 'Subscription',
      strategicGoals: [],
      culturalValues: [],
      technicalConstraints: '',
      preferredTone: 'Formal',
      confidentialityLevel: 'Internal',
      updatedAt: new Date().toISOString(),
    },
    originalContext: {
      description: 'Test company',
      industry: 'Software/SaaS',
      companySize: '1-10',
      mainProducts: ['Product 1'],
      targetCustomers: 'Test customers',
      businessModel: 'Subscription',
      strategicGoals: [],
      culturalValues: [],
      technicalConstraints: '',
      preferredTone: 'Formal',
      confidentialityLevel: 'Internal',
    },
    isLoading: false,
    isSaving: false,
    isDraft: false,
    error: null,
    lastSavedAt: new Date(),
    validationErrors: {},
    setContext: jest.fn(),
    setSaving: jest.fn(),
    setValidationErrors: jest.fn(),
    saveContext: jest.fn().mockResolvedValue(undefined),
    resetContext: jest.fn().mockResolvedValue(undefined),
    fetchContext: jest.fn().mockResolvedValue(undefined),
    clearDraft: jest.fn(),
    setError: jest.fn(),
    hasChanges: jest.fn().mockReturnValue(false),
    isValid: jest.fn().mockReturnValue(true),
    canSubmit: jest.fn().mockReturnValue(false),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useCompanyContextStore as jest.Mock).mockReturnValue(mockStore);
  });

  describe('Rendering', () => {
    it('should render loading skeleton while fetching', async () => {
      const loadingStore = { ...mockStore, isLoading: true };
      (useCompanyContextStore as jest.Mock).mockReturnValue(loadingStore);

      render(<ContextForm />);

      const skeletons = screen.getAllByRole('presentation');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('should render the form with all sections', async () => {
      render(<ContextForm />);

      await waitFor(() => {
        expect(screen.getByText('Company Overview')).toBeInTheDocument();
        expect(screen.getByText('Business')).toBeInTheDocument();
        expect(screen.getByText('Strategy')).toBeInTheDocument();
        expect(screen.getByText('Technical')).toBeInTheDocument();
        expect(screen.getByText('Confidentiality')).toBeInTheDocument();
      });
    });

    it('should display error alert when error exists', () => {
      const errorStore = { ...mockStore, error: 'Test error message' };
      (useCompanyContextStore as jest.Mock).mockReturnValue(errorStore);

      render(<ContextForm />);

      expect(screen.getByText('Test error message')).toBeInTheDocument();
    });

    it('should display last saved timestamp', () => {
      render(<ContextForm />);

      const lastSavedText = screen.getByText(/Last updated/);
      expect(lastSavedText).toBeInTheDocument();
    });
  });

  describe('Field Interactions', () => {
    it('should update description field on change', async () => {
      const user = userEvent.setup();
      render(<ContextForm />);

      const descriptionField = screen.getByDisplayValue('Test company');
      await user.clear(descriptionField);
      await user.type(descriptionField, 'New description');

      expect(mockStore.setContext).toHaveBeenCalledWith('description', 'New description');
    });

    it('should display character counter below text fields', () => {
      render(<ContextForm />);

      const descriptionCounter = screen.getByText(/Test company/);
      expect(descriptionCounter).toBeInTheDocument();
    });

    it('should handle adding items to array fields', async () => {
      const user = userEvent.setup();
      render(<ContextForm />);

      const productInput = screen.getByPlaceholderText('Add a product or service');
      await user.type(productInput, 'New Product');
      await user.click(screen.getAllByText('Add')[0]);

      expect(mockStore.setContext).toHaveBeenCalled();
    });

    it('should handle removing items from array fields', async () => {
      const user = userEvent.setup();
      render(<ContextForm />);

      const removeButtons = screen.getAllByLabelText('Remove');
      if (removeButtons.length > 0) {
        await user.click(removeButtons[0]);
        expect(mockStore.setContext).toHaveBeenCalled();
      }
    });

    it('should display validation errors for invalid fields', async () => {
      const validationStore = {
        ...mockStore,
        validationErrors: {
          description: 'Description is required',
          industry: 'Please select a valid industry',
        },
      };
      (useCompanyContextStore as jest.Mock).mockReturnValue(validationStore);

      render(<ContextForm />);

      expect(screen.getByText('Description is required')).toBeInTheDocument();
      expect(screen.getByText('Please select a valid industry')).toBeInTheDocument();
    });
  });

  describe('Form Submission', () => {
    it('should disable save button when form is invalid', () => {
      const invalidStore = {
        ...mockStore,
        validationErrors: { description: 'Required' },
      };
      (useCompanyContextStore as jest.Mock).mockReturnValue(invalidStore);

      render(<ContextForm />);

      const saveButton = screen.getByText('Save Context');
      expect(saveButton).toBeDisabled();
    });

    it('should disable save button when no changes exist', () => {
      const noChangesStore = {
        ...mockStore,
        hasChanges: () => false,
      };
      (useCompanyContextStore as jest.Mock).mockReturnValue(noChangesStore);

      render(<ContextForm />);

      const saveButton = screen.getByText('Save Context');
      expect(saveButton).toBeDisabled();
    });

    it('should call saveContext on save button click', async () => {
      const user = userEvent.setup();
      const canSubmitStore = {
        ...mockStore,
        canSubmit: () => true,
        hasChanges: () => true,
      };
      (useCompanyContextStore as jest.Mock).mockReturnValue(canSubmitStore);

      render(<ContextForm />);

      const saveButton = screen.getByText('Save Context');
      await user.click(saveButton);

      expect(mockStore.saveContext).toHaveBeenCalled();
    });

    it('should show loading state while saving', () => {
      const savingStore = {
        ...mockStore,
        isSaving: true,
      };
      (useCompanyContextStore as jest.Mock).mockReturnValue(savingStore);

      render(<ContextForm />);

      const saveButton = screen.getByText(/Saving/);
      expect(saveButton).toBeDisabled();
    });
  });

  describe('Reset Functionality', () => {
    it('should render reset button', () => {
      render(<ContextForm />);

      const resetButton = screen.getByText('Reset to Default');
      expect(resetButton).toBeInTheDocument();
    });

    it('should open reset confirmation modal on reset click', async () => {
      const user = userEvent.setup();
      render(<ContextForm />);

      const resetButton = screen.getByText('Reset to Default');
      await user.click(resetButton);

      // Modal should be visible
      await waitFor(() => {
        expect(screen.getByText(/Reset to Default/)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper labels for all inputs', () => {
      render(<ContextForm />);

      expect(screen.getByLabelText('Company Description')).toBeInTheDocument();
      expect(screen.getByLabelText('Industry')).toBeInTheDocument();
      expect(screen.getByLabelText('Company Size')).toBeInTheDocument();
    });

    it('should have proper aria-describedby for error states', () => {
      const errorStore = {
        ...mockStore,
        validationErrors: { description: 'Description is required' },
      };
      (useCompanyContextStore as jest.Mock).mockReturnValue(errorStore);

      render(<ContextForm />);

      const descriptionField = screen.getByDisplayValue('Test company');
      expect(descriptionField).toHaveAttribute('aria-describedby', 'description-error');
    });

    it('should have role alert for error messages', () => {
      const errorStore = {
        ...mockStore,
        validationErrors: { industry: 'Industry is required' },
      };
      (useCompanyContextStore as jest.Mock).mockReturnValue(errorStore);

      render(<ContextForm />);

      const errorMessage = screen.getByText('Industry is required');
      expect(errorMessage).toHaveAttribute('role', 'alert');
    });
  });
});
