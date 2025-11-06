'use client';

import { useState, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Loader2 } from 'lucide-react';

interface ResetContextModalProps {
  onConfirm: () => Promise<void>;
  isLoading?: boolean;
  children: ReactNode;
}

export function ResetContextModal({
  onConfirm,
  isLoading = false,
  children,
}: ResetContextModalProps) {
  const t = useTranslations('settings.organizationContext');
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      console.error('Error resetting context:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div onClick={() => setOpen(true)}>{children}</div>

      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <DialogTitle>{t('reset.confirm.title')}</DialogTitle>
          </div>
          <DialogDescription className="mt-2">
            {t('reset.confirm.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="bg-red-50 border border-red-200 rounded-md p-3">
          <p className="text-sm text-red-800">{t('reset.confirm.warning')}</p>
        </div>

        <DialogFooter className="flex gap-2 sm:flex-row-reverse">
          <Button
            onClick={handleConfirm}
            variant="destructive"
            disabled={isSubmitting || isLoading}
            className="gap-2"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('reset.confirm.resetButton')}
          </Button>
          <Button
            onClick={() => setOpen(false)}
            variant="outline"
            disabled={isSubmitting || isLoading}
          >
            {t('reset.confirm.cancelButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
