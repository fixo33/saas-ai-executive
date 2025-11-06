import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { CompanyContext } from '@/types/company-context';
import * as contextService from '@/services/api/tenant-context.service';

/**
 * Default empty company context
 */
const DEFAULT_CONTEXT: CompanyContext = {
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

/**
 * Validation errors by field
 */
type ValidationErrors = Record<string, string>;

/**
 * Store state interface
 */
interface CompanyContextState {
  // State
  context: CompanyContext;
  originalContext: CompanyContext;
  isLoading: boolean;
  isSaving: boolean;
  isDraft: boolean;
  error: string | null;
  lastSavedAt: Date | null;
  validationErrors: ValidationErrors;

  // Actions
  setContext: (field: keyof CompanyContext, value: any) => void;
  setSaving: (isSaving: boolean) => void;
  setValidationErrors: (errors: ValidationErrors) => void;
  saveContext: () => Promise<void>;
  resetContext: () => Promise<void>;
  fetchContext: () => Promise<void>;
  clearDraft: () => void;
  setError: (error: string | null) => void;

  // Computed properties
  hasChanges: () => boolean;
  isValid: () => boolean;
  canSubmit: () => boolean;
}

/**
 * Company Context Store
 * Manages all state related to company context management
 */
export const useCompanyContextStore = create<CompanyContextState>()(
  devtools(
    (set, get) => ({
      // Initial state
      context: DEFAULT_CONTEXT,
      originalContext: DEFAULT_CONTEXT,
      isLoading: false,
      isSaving: false,
      isDraft: false,
      error: null,
      lastSavedAt: null,
      validationErrors: {},

      // Action: Update a single context field
      setContext: (field, value) => {
        set((state) => {
          const updatedContext = {
            ...state.context,
            [field]: value,
          };
          return {
            context: updatedContext,
            isDraft: true,
            error: null,
          };
        });

        // Auto-save to localStorage (debounced in component)
        try {
          const state = get();
          localStorage.setItem(
            'company_context_draft',
            JSON.stringify(state.context)
          );
        } catch (err) {
          console.warn('Failed to save draft to localStorage:', err);
        }
      },

      // Action: Set saving state
      setSaving: (isSaving) => {
        set({ isSaving });
      },

      // Action: Set validation errors
      setValidationErrors: (errors) => {
        set({ validationErrors: errors });
      },

      // Action: Save context to API
      saveContext: async () => {
        const state = get();

        // Don't save if already saving or no changes
        if (state.isSaving || !state.hasChanges()) {
          return;
        }

        set({ isSaving: true, error: null });

        try {
          const savedContext = await contextService.updateContext(state.context);
          set({
            originalContext: savedContext,
            isDraft: false,
            isSaving: false,
            lastSavedAt: new Date(),
            error: null,
          });

          // Clear localStorage draft on successful save
          try {
            localStorage.removeItem('company_context_draft');
          } catch (err) {
            console.warn('Failed to clear draft from localStorage:', err);
          }
        } catch (error: any) {
          const errorMessage = error.message || 'Failed to save company context';
          set({
            isSaving: false,
            error: errorMessage,
          });
          throw error;
        }
      },

      // Action: Reset context to original
      resetContext: async () => {
        const state = get();

        set({ isSaving: true, error: null });

        try {
          await contextService.resetContext();
          set({
            context: DEFAULT_CONTEXT,
            originalContext: DEFAULT_CONTEXT,
            isDraft: false,
            isSaving: false,
            lastSavedAt: new Date(),
            error: null,
            validationErrors: {},
          });

          // Clear localStorage draft
          try {
            localStorage.removeItem('company_context_draft');
          } catch (err) {
            console.warn('Failed to clear draft from localStorage:', err);
          }
        } catch (error: any) {
          const errorMessage = error.message || 'Failed to reset company context';
          set({
            isSaving: false,
            error: errorMessage,
          });
          throw error;
        }
      },

      // Action: Fetch context from API
      fetchContext: async () => {
        set({ isLoading: true, error: null });

        try {
          // Try to load from localStorage first
          let draft: CompanyContext | null = null;
          try {
            const draftJson = localStorage.getItem('company_context_draft');
            if (draftJson) {
              draft = JSON.parse(draftJson);
            }
          } catch (err) {
            console.warn('Failed to load draft from localStorage:', err);
          }

          // Fetch from API
          const fetchedContext = await contextService.getContext();

          // If draft exists, use draft as context but keep originalContext from API
          set({
            context: draft || fetchedContext,
            originalContext: fetchedContext,
            isLoading: false,
            error: null,
            isDraft: !!draft,
            lastSavedAt: fetchedContext.updatedAt
              ? new Date(fetchedContext.updatedAt)
              : null,
          });
        } catch (error: any) {
          const errorMessage = error.message || 'Failed to fetch company context';
          set({
            isLoading: false,
            error: errorMessage,
            context: DEFAULT_CONTEXT,
            originalContext: DEFAULT_CONTEXT,
          });
          throw error;
        }
      },

      // Action: Clear draft flag
      clearDraft: () => {
        set({ isDraft: false });
      },

      // Action: Set error message
      setError: (error) => {
        set({ error });
      },

      // Computed: Check if form has unsaved changes
      hasChanges: () => {
        const state = get();
        return JSON.stringify(state.context) !== JSON.stringify(state.originalContext);
      },

      // Computed: Check if form is valid (no validation errors)
      isValid: () => {
        const state = get();
        return Object.keys(state.validationErrors).length === 0;
      },

      // Computed: Check if form can be submitted
      canSubmit: () => {
        const state = get();
        return (
          state.isValid() &&
          state.hasChanges() &&
          !state.isSaving &&
          !state.isLoading
        );
      },
    }),
    { name: 'CompanyContextStore' }
  )
);
