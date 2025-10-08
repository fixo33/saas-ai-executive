import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Clock, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ProcessingStatusType = 'pending' | 'processing' | 'completed' | 'failed';

interface ProcessingStatusProps {
  status: ProcessingStatusType;
  errorMessage?: string | null;
}

const getStatusIcon = (status: ProcessingStatusType) => {
  switch (status) {
    case 'pending':
      return <Clock className="h-4 w-4" />;
    case 'processing':
      return <Loader2 className="h-4 w-4 animate-spin" />;
    case 'completed':
      return <CheckCircle className="h-4 w-4" />;
    case 'failed':
      return <XCircle className="h-4 w-4" />;
  }
};

const getStatusVariant = (status: ProcessingStatusType) => {
  switch (status) {
    case 'pending':
      return 'secondary'; // Gray
    case 'processing':
      return 'default'; // Blue
    case 'completed':
      return 'outline'; // Will be styled green with custom className
    case 'failed':
      return 'destructive'; // Red
  }
};

const getStatusLabel = (status: ProcessingStatusType) => {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'processing':
      return 'Processing';
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
  }
};

export function ProcessingStatus({ status, errorMessage }: ProcessingStatusProps) {
  const variant = getStatusVariant(status);
  const icon = getStatusIcon(status);
  const label = getStatusLabel(status);

  return (
    <div className="flex flex-col gap-1">
      <Badge
        variant={variant}
        className={cn(
          'flex items-center gap-1',
          status === 'completed' && 'bg-green-100 text-green-800 border-green-200 hover:bg-green-100/80'
        )}
      >
        {icon}
        <span>{label}</span>
      </Badge>
      {status === 'failed' && errorMessage && (
        <p className="text-xs text-red-600 mt-1">{errorMessage}</p>
      )}
    </div>
  );
}
