import React from 'react';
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
      return 'secondary'; // Gray
    case 'processing':
      return 'default'; // Blue
    case 'completed':
      return 'outline'; // Will be styled green with custom className
    case 'failed':
      return 'destructive'; // Red
  }
};

const getStatusLabel = (status: SharedProcessingStatus) => {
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

  const statusBadge = (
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
  );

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
