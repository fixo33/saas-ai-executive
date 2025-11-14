'use client';

import { useEffect, useCallback, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button as DeleteButton } from '@/components/ui/button';
import { Loader2, X, AlertCircle, Eye, MessageCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCompanyContextStore } from '@/stores/company-context.store';
import { useCompanyContextValidation } from '@/hooks/useCompanyContextValidation';
import {
  CompanyContext,
  INDUSTRIES,
  COMPANY_SIZES,
  BUSINESS_MODELS,
  TONES,
  CONFIDENTIALITY_LEVELS,
} from '@/types/company-context';
import { toast } from '@/lib/hooks/use-toast';
import { ContextFormSkeleton } from './context-form-skeleton';
import { ResetContextModal } from './reset-context-modal';
import { ContextPreviewModal } from './context-preview-modal';
import { DemoChatPreview } from './demo-chat-preview';
import { ContextChangeHistory } from './context-change-history';
import { cn } from '@/lib/utils';

export function ContextForm() {
  const t = useTranslations('settings.organizationContext');
  const tValidation = useTranslations('settings.organizationContext.validation');

  const {
    context,
    isLoading,
    isSaving,
    isDraft,
    error,
    lastSavedAt,
    validationErrors,
    setContext,
    fetchContext,
    saveContext,
    resetContext,
    setValidationErrors,
    setError,
    hasChanges: getHasChanges,
  } = useCompanyContextStore();

  const validation = useCompanyContextValidation(context);
  const showResetModal = useRef(false);
  const autoSaveTimeout = useRef<NodeJS.Timeout>();

  // State for preview modals
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showDemoChatModal, setShowDemoChatModal] = useState(false);

  // Fetch context on mount
  useEffect(() => {
    fetchContext().catch((err) => {
      console.error('Failed to fetch context:', err);
      // Error is already handled in store
    });
  }, [fetchContext]);

  // Update validation errors in store
  useEffect(() => {
    setValidationErrors(validation.errors);
  }, [validation.errors, setValidationErrors]);

  // Auto-save to localStorage every 10 seconds (debounced)
  useEffect(() => {
    if (isDraft) {
      if (autoSaveTimeout.current) {
        clearTimeout(autoSaveTimeout.current);
      }

      autoSaveTimeout.current = setTimeout(() => {
        try {
          localStorage.setItem(
            'company_context_draft',
            JSON.stringify(context)
          );
          // Optionally show a draft saved notification (can be disabled to reduce noise)
          // toast({ title: t('draftSaved') });
        } catch (err) {
          console.warn('Failed to save draft:', err);
        }
      }, 10000); // 10 seconds
    }

    return () => {
      if (autoSaveTimeout.current) {
        clearTimeout(autoSaveTimeout.current);
      }
    };
  }, [isDraft, context, t]);

  // Handle field change
  const handleFieldChange = useCallback(
    (field: keyof CompanyContext, value: any) => {
      setContext(field, value);
    },
    [setContext]
  );

  // Handle adding items to array fields
  const handleAddArrayItem = useCallback(
    (field: 'mainProducts' | 'strategicGoals' | 'culturalValues', value: string) => {
      if (!value.trim()) return;

      const currentArray = (context[field] || []) as string[];
      if (!currentArray.includes(value.trim())) {
        handleFieldChange(field, [...currentArray, value.trim()]);
      }
    },
    [context, handleFieldChange]
  );

  // Handle removing items from array fields
  const handleRemoveArrayItem = useCallback(
    (field: 'mainProducts' | 'strategicGoals' | 'culturalValues', index: number) => {
      const currentArray = (context[field] || []) as string[];
      handleFieldChange(
        field,
        currentArray.filter((_, i) => i !== index)
      );
    },
    [context, handleFieldChange]
  );

  // Handle save
  const handleSave = async () => {
    if (!validation.isValid) {
      toast({
        title: t('validation.invalid'),
        description: t('validation.fixErrors'),
        variant: 'destructive',
      });
      return;
    }

    try {
      await saveContext();
      toast({
        title: t('success'),
        description: t('saved'),
      });
    } catch (err: any) {
      toast({
        title: t('error'),
        description: err.message || t('saveFailed'),
        variant: 'destructive',
      });
    }
  };

  // Handle reset
  const handleReset = async () => {
    try {
      await resetContext();
      toast({
        title: t('success'),
        description: t('reset'),
      });
    } catch (err: any) {
      toast({
        title: t('error'),
        description: err.message || t('resetFailed'),
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return <ContextFormSkeleton />;
  }

  const hasChanges = getHasChanges();
  const canSubmit = validation.isValid && hasChanges && !isSaving;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t('title')}</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {t('description')}
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Main Form Card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('form.title')}</CardTitle>
          <CardDescription>{t('form.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            {/* Company Overview Section */}
            <div>
              <h3 className="text-lg font-semibold mb-4">{t('sections.companyOverview')}</h3>
              <div className="space-y-4">
                {/* Description Field */}
                <div className="space-y-2">
                  <Label htmlFor="description">{t('fields.description.label')}</Label>
                  <p className="text-xs text-muted-foreground">
                    {t('fields.description.help')}
                  </p>
                  <Textarea
                    id="description"
                    placeholder={t('fields.description.placeholder')}
                    value={context.description || ''}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    maxLength={500}
                    className={cn(
                      'min-h-24 resize-none',
                      validationErrors.description && 'border-red-500'
                    )}
                    aria-describedby={validationErrors.description ? 'description-error' : undefined}
                  />
                  <div className="flex justify-between items-center">
                    <div className="text-xs text-muted-foreground">
                      {(context.description || '').length} / 500
                    </div>
                    {validationErrors.description && (
                      <p id="description-error" className="text-xs text-red-500" role="alert">
                        {validationErrors.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Industry Field */}
                <div className="space-y-2">
                  <Label htmlFor="industry">{t('fields.industry.label')}</Label>
                  <Select value={context.industry} onValueChange={(val) => handleFieldChange('industry', val)}>
                    <SelectTrigger
                      id="industry"
                      className={cn(validationErrors.industry && 'border-red-500')}
                      aria-describedby={validationErrors.industry ? 'industry-error' : undefined}
                    >
                      <SelectValue placeholder={t('fields.industry.placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      {INDUSTRIES.map((industry) => (
                        <SelectItem key={industry} value={industry}>
                          {industry}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.industry && (
                    <p id="industry-error" className="text-xs text-red-500" role="alert">
                      {validationErrors.industry}
                    </p>
                  )}
                </div>

                {/* Company Size Field */}
                <div className="space-y-2">
                  <Label htmlFor="companySize">{t('fields.companySize.label')}</Label>
                  <Select value={context.companySize} onValueChange={(val) => handleFieldChange('companySize', val)}>
                    <SelectTrigger
                      id="companySize"
                      className={cn(validationErrors.companySize && 'border-red-500')}
                      aria-describedby={validationErrors.companySize ? 'companySize-error' : undefined}
                    >
                      <SelectValue placeholder={t('fields.companySize.placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPANY_SIZES.map((size) => (
                        <SelectItem key={size} value={size}>
                          {size}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.companySize && (
                    <p id="companySize-error" className="text-xs text-red-500" role="alert">
                      {validationErrors.companySize}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Business Section */}
            <div>
              <h3 className="text-lg font-semibold mb-4">{t('sections.business')}</h3>
              <div className="space-y-4">
                {/* Main Products Field */}
                <div className="space-y-2">
                  <Label>{t('fields.mainProducts.label')}</Label>
                  <p className="text-xs text-muted-foreground">
                    {t('fields.mainProducts.help')}
                  </p>
                  <div className="flex gap-2 mb-2">
                    <Input
                      id="mainProductsInput"
                      placeholder={t('fields.mainProducts.placeholder')}
                      maxLength={100}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddArrayItem(
                            'mainProducts',
                            (e.target as HTMLInputElement).value
                          );
                          (e.target as HTMLInputElement).value = '';
                        }
                      }}
                      aria-describedby={validationErrors.mainProducts ? 'mainProducts-error' : undefined}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const input = document.getElementById('mainProductsInput') as HTMLInputElement;
                        handleAddArrayItem('mainProducts', input.value);
                        input.value = '';
                      }}
                    >
                      {t('buttons.add')}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(context.mainProducts || []).map((product, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="flex items-center gap-1 px-2 py-1"
                      >
                        {product}
                        <DeleteButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-transparent"
                          onClick={() => handleRemoveArrayItem('mainProducts', idx)}
                          aria-label={t('buttons.remove')}
                        >
                          <X className="h-3 w-3" />
                        </DeleteButton>
                      </Badge>
                    ))}
                  </div>
                  {validationErrors.mainProducts && (
                    <p id="mainProducts-error" className="text-xs text-red-500" role="alert">
                      {validationErrors.mainProducts}
                    </p>
                  )}
                </div>

                {/* Target Customers Field */}
                <div className="space-y-2">
                  <Label htmlFor="targetCustomers">{t('fields.targetCustomers.label')}</Label>
                  <Textarea
                    id="targetCustomers"
                    placeholder={t('fields.targetCustomers.placeholder')}
                    value={context.targetCustomers || ''}
                    onChange={(e) => handleFieldChange('targetCustomers', e.target.value)}
                    maxLength={300}
                    className={cn(
                      'min-h-20 resize-none',
                      validationErrors.targetCustomers && 'border-red-500'
                    )}
                    aria-describedby={validationErrors.targetCustomers ? 'targetCustomers-error' : undefined}
                  />
                  <div className="flex justify-between items-center">
                    <div className="text-xs text-muted-foreground">
                      {(context.targetCustomers || '').length} / 300
                    </div>
                    {validationErrors.targetCustomers && (
                      <p id="targetCustomers-error" className="text-xs text-red-500" role="alert">
                        {validationErrors.targetCustomers}
                      </p>
                    )}
                  </div>
                </div>

                {/* Business Model Field */}
                <div className="space-y-2">
                  <Label htmlFor="businessModel">{t('fields.businessModel.label')}</Label>
                  <Textarea
                    id="businessModel"
                    placeholder={t('fields.businessModel.placeholder')}
                    value={context.businessModel || ''}
                    onChange={(e) => handleFieldChange('businessModel', e.target.value)}
                    maxLength={200}
                    className={cn(
                      'min-h-20 resize-none',
                      validationErrors.businessModel && 'border-red-500'
                    )}
                    aria-describedby={validationErrors.businessModel ? 'businessModel-error' : undefined}
                  />
                  <div className="flex justify-between items-center">
                    <div className="text-xs text-muted-foreground">
                      {(context.businessModel || '').length} / 200
                    </div>
                    {validationErrors.businessModel && (
                      <p id="businessModel-error" className="text-xs text-red-500" role="alert">
                        {validationErrors.businessModel}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Strategy Section (Optional) */}
            <div>
              <h3 className="text-lg font-semibold mb-4">{t('sections.strategy')} <span className="text-xs text-muted-foreground">({t('optional')})</span></h3>
              <div className="space-y-4">
                {/* Strategic Goals Field */}
                <div className="space-y-2">
                  <Label>{t('fields.strategicGoals.label')}</Label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      id="strategicGoalsInput"
                      placeholder={t('fields.strategicGoals.placeholder')}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddArrayItem(
                            'strategicGoals',
                            (e.target as HTMLInputElement).value
                          );
                          (e.target as HTMLInputElement).value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const input = document.getElementById('strategicGoalsInput') as HTMLInputElement;
                        handleAddArrayItem('strategicGoals', input.value);
                        input.value = '';
                      }}
                    >
                      {t('buttons.add')}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(context.strategicGoals || []).map((goal, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="flex items-center gap-1 px-2 py-1"
                      >
                        {goal}
                        <DeleteButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-transparent"
                          onClick={() => handleRemoveArrayItem('strategicGoals', idx)}
                          aria-label={t('buttons.remove')}
                        >
                          <X className="h-3 w-3" />
                        </DeleteButton>
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Cultural Values Field */}
                <div className="space-y-2">
                  <Label>{t('fields.culturalValues.label')}</Label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      id="culturalValuesInput"
                      placeholder={t('fields.culturalValues.placeholder')}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddArrayItem(
                            'culturalValues',
                            (e.target as HTMLInputElement).value
                          );
                          (e.target as HTMLInputElement).value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const input = document.getElementById('culturalValuesInput') as HTMLInputElement;
                        handleAddArrayItem('culturalValues', input.value);
                        input.value = '';
                      }}
                    >
                      {t('buttons.add')}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(context.culturalValues || []).map((value, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="flex items-center gap-1 px-2 py-1"
                      >
                        {value}
                        <DeleteButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-transparent"
                          onClick={() => handleRemoveArrayItem('culturalValues', idx)}
                          aria-label={t('buttons.remove')}
                        >
                          <X className="h-3 w-3" />
                        </DeleteButton>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Technical Section (Optional) */}
            <div>
              <h3 className="text-lg font-semibold mb-4">{t('sections.technical')} <span className="text-xs text-muted-foreground">({t('optional')})</span></h3>
              <div className="space-y-4">
                {/* Technical Constraints Field */}
                <div className="space-y-2">
                  <Label htmlFor="technicalConstraints">{t('fields.technicalConstraints.label')}</Label>
                  <Textarea
                    id="technicalConstraints"
                    placeholder={t('fields.technicalConstraints.placeholder')}
                    value={context.technicalConstraints || ''}
                    onChange={(e) => handleFieldChange('technicalConstraints', e.target.value)}
                    maxLength={500}
                    className={cn(
                      'min-h-20 resize-none',
                      validationErrors.technicalConstraints && 'border-red-500'
                    )}
                    aria-describedby={validationErrors.technicalConstraints ? 'technicalConstraints-error' : undefined}
                  />
                  <div className="flex justify-between items-center">
                    <div className="text-xs text-muted-foreground">
                      {(context.technicalConstraints || '').length} / 500
                    </div>
                    {validationErrors.technicalConstraints && (
                      <p id="technicalConstraints-error" className="text-xs text-red-500" role="alert">
                        {validationErrors.technicalConstraints}
                      </p>
                    )}
                  </div>
                </div>

                {/* Preferred Tone Field */}
                <div className="space-y-2">
                  <Label htmlFor="preferredTone">{t('fields.preferredTone.label')}</Label>
                  <Select value={context.preferredTone || ''} onValueChange={(val) => handleFieldChange('preferredTone', val)}>
                    <SelectTrigger
                      id="preferredTone"
                      className={cn(validationErrors.preferredTone && 'border-red-500')}
                      aria-describedby={validationErrors.preferredTone ? 'preferredTone-error' : undefined}
                    >
                      <SelectValue placeholder={t('fields.preferredTone.placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">{t('fields.preferredTone.placeholder')}</SelectItem>
                      {TONES.map((tone) => (
                        <SelectItem key={tone} value={tone}>
                          {tone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.preferredTone && (
                    <p id="preferredTone-error" className="text-xs text-red-500" role="alert">
                      {validationErrors.preferredTone}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Confidentiality Section */}
            <div>
              <h3 className="text-lg font-semibold mb-4">{t('sections.confidentiality')}</h3>
              <div className="space-y-2">
                <Label htmlFor="confidentialityLevel">{t('fields.confidentialityLevel.label')}</Label>
                <Select
                  value={context.confidentialityLevel}
                  onValueChange={(val) => handleFieldChange('confidentialityLevel', val)}
                >
                  <SelectTrigger
                    id="confidentialityLevel"
                    className={cn(validationErrors.confidentialityLevel && 'border-red-500')}
                    aria-describedby={validationErrors.confidentialityLevel ? 'confidentialityLevel-error' : undefined}
                  >
                    <SelectValue placeholder={t('fields.confidentialityLevel.placeholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    {CONFIDENTIALITY_LEVELS.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {validationErrors.confidentialityLevel && (
                  <p id="confidentialityLevel-error" className="text-xs text-red-500" role="alert">
                    {validationErrors.confidentialityLevel}
                  </p>
                )}
              </div>
            </div>

            {/* Last Saved Timestamp */}
            {lastSavedAt && (
              <div className="text-xs text-muted-foreground pt-4 border-t">
                {t('lastSaved')}: {lastSavedAt.toLocaleDateString()} {lastSavedAt.toLocaleTimeString()}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Form Actions */}
      <div className="space-y-4">
        {/* Preview and Demo Buttons */}
        <div className="flex gap-2 justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowDemoChatModal(true)}
            className="gap-2"
          >
            <MessageCircle className="h-4 w-4" />
            Ver cómo afecta tu contexto
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPreviewModal(true)}
            className="gap-2"
          >
            <Eye className="h-4 w-4" />
            Vista previa
          </Button>
        </div>

        {/* Submit and Reset Buttons */}
        <div className="flex gap-3 justify-end">
          <ResetContextModal onConfirm={handleReset} isLoading={isSaving}>
            <Button variant="outline" disabled={isSaving}>
              {t('buttons.reset')}
            </Button>
          </ResetContextModal>

          <Button
            onClick={handleSave}
            disabled={!validation.isValid || !hasChanges || isSaving || isLoading}
            className="gap-2"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSaving ? t('buttons.saving') : t('buttons.save')}
          </Button>
        </div>
      </div>

      {/* Change History Section */}
      {Object.keys(context).length > 0 && (
        <div className="mt-8 pt-8 border-t">
          <ContextChangeHistory />
        </div>
      )}

      {/* Context Preview Modal */}
      <ContextPreviewModal
        open={showPreviewModal}
        onOpenChange={setShowPreviewModal}
        context={context as CompanyContext}
      />

      {/* Demo Chat Preview Modal */}
      <Dialog open={showDemoChatModal} onOpenChange={setShowDemoChatModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Previsualización de contexto en chat</DialogTitle>
          </DialogHeader>
          {context && Object.keys(context).length > 0 ? (
            <DemoChatPreview context={context as CompanyContext} />
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>Configura tu contexto primero para ver ejemplos personalizados</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
