'use client';

import { useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Citation } from '@saas-ai-executive/shared/types';

interface CitationCardProps {
  citation: Citation;
  index: number; // 1-based numbering for [1], [2], [3]
  onClick: () => void; // Opens document viewer modal
}

export function CitationCard({ citation, index, onClick }: CitationCardProps) {
  // Handle keyboard interactions for accessibility
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  }, [onClick]);

  // Truncate chunk content to 100 characters with ellipsis
  const truncatedContent = citation.chunk_content.length > 100
    ? `${citation.chunk_content.slice(0, 100)}...`
    : citation.chunk_content;

  // Calculate relevance percentage
  const relevancePercentage = Math.round(citation.relevance_score * 100);

  return (
    <Card
      className="relative p-3 hover:scale-105 hover:shadow-md transition-all cursor-pointer focus:ring-2 focus:ring-primary border border-gray-200 dark:border-gray-700"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`View full context from ${citation.document_name}`}
    >
      {/* Citation number badge in top-left corner */}
      <Badge
        variant="secondary"
        className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs"
        aria-label={`Citation ${index}`}
      >
        [{index}]
      </Badge>

      <div className="pl-8 pt-4 space-y-2">
        {/* Document name and group info */}
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className="font-semibold text-sm text-foreground leading-tight">
            {citation.document_name}
          </h4>

          {/* Group badge if available */}
          {citation.group_name && (
            <Badge
              variant="secondary"
              className="text-xs"
              style={{
                backgroundColor: citation.group_color ? `${citation.group_color}20` : undefined,
                borderColor: citation.group_color || undefined,
                borderWidth: '1px'
              }}
            >
              {citation.group_name}
            </Badge>
          )}
        </div>

        {/* Truncated chunk content */}
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {truncatedContent}
        </p>

        {/* Relevance score */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Relevancia: {relevancePercentage}%
          </span>
        </div>
      </div>
    </Card>
  );
}