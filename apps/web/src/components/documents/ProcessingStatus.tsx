import React from 'react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Clock, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProcessingStatus as SharedProcessingStatus } from '@saas-ai-executive/shared';

interface ProcessingStatusProps {
  status: SharedProcessingStatus;
  errorMessage?: string | null;
}

const getStatusIcon = (status: SharedProcessingStatus) => {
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

const getStatusVariant = (status: SharedProcessingStatus) => {
  switch (status) {
    case 'pending':
      return 'orange'; // Orange for pending
    case 'processing':
      return 'default'; // Blue for processing
    case 'completed':
      return 'green'; // Green for completed
    case 'failed':
      return 'destructive'; // Red for failed
  }
};

const getStatusClasses = (status: SharedProcessingStatus) => {
  switch (status) {
    case 'pending':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'processing':
      return 'bg-blue-100 text-blue-800 border-blue-200 animate-pulse';
    case 'completed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'failed':
      return 'bg-red-100 text-red-800 border-red-200';
  }
};

export function ProcessingStatus({ status, errorMessage }: ProcessingStatusProps) {
  const t = useTranslations('documents.status');
  const variant = getStatusVariant(status);
  const icon = getStatusIcon(status);
  const label = t(status);
  const statusClasses = getStatusClasses(status);

  const statusBadge = (
    <Badge
      variant={variant}
      className={cn(
        'flex items-center gap-1 transition-all duration-300',
        statusClasses
      )}
    >
      {icon}
      <span>{label}</span>
    </Badge>
  );

  // For processing status, add tooltip indicating real-time monitoring
  if (status === 'processing') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {statusBadge}
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-sm max-w-xs">
              Processing in progress. Status is being checked automatically every 2 seconds.
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (status === 'failed' && errorMessage) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {statusBadge}
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-sm max-w-xs">{errorMessage}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return statusBadge;
}
