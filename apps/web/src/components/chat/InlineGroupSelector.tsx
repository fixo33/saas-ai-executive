'use client';

import { useState, useEffect, useCallback } from 'react';
import { useChatStore } from '@/lib/stores/chatStore';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Search, X, ChevronDown } from 'lucide-react';

interface InlineGroupSelectorProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onCompositionStart: () => void;
  onCompositionEnd: () => void;
  disabled?: boolean;
  className?: string;
}

export function InlineGroupSelector({
  value,
  onChange,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  disabled = false,
  className
}: InlineGroupSelectorProps) {
  const { selectedGroupIds, setSelectedGroupIds } = useChatStore();
  const { data: groupsData } = useDocumentGroups();
  const [isExpanded, setIsExpanded] = useState(false);

  const groups = groupsData?.groups || [];

  // Parse existing value to extract mentions
  const parseMentions = useCallback((text: string) => {
    const mentionRegex = /@(\w+)(?:\s|$)/g;
    const mentions: string[] = [];
    let match;

    while ((match = mentionRegex.exec(text)) !== null) {
      const mentionText = match[1].toLowerCase();
      const group = groups.find(g => g.name.toLowerCase() === mentionText);
      if (group && !mentions.includes(group.id)) {
        mentions.push(group.id);
      }
    }

    return mentions;
  }, [groups]);

  // Update selected groups when value changes
  useEffect(() => {
    const mentions = parseMentions(value);
    setSelectedGroupIds(mentions);
  }, [value, parseMentions, setSelectedGroupIds]);

  // Handle group badge removal
  const handleBadgeRemove = (groupId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    // Find and remove mention from text
    const group = groups.find(g => g.id === groupId);
    if (!group) return;

    const mentionRegex = new RegExp(`@${group.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`, 'g');
    const newValue = value.replace(mentionRegex, '').replace(/\s+/g, ' ').trim();

    onChange(newValue);
  };

  // Handle expand/collapse for multiple groups
  const handleExpandClick = () => {
    setIsExpanded(!isExpanded);
  };

  // Get selected groups information
  const selectedGroups = groups.filter(group => selectedGroupIds.includes(group.id));
  const showCompactView = selectedGroups.length > 2 && !isExpanded;

  return (
    <div className={cn("relative", className)}>
      {/* Selected groups filter chips */}
      {selectedGroups.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          {/* <span className="text-xs text-muted-foreground mr-1">Filtered by:</span> */}
          {showCompactView ? (
            // Compact view for 3+ groups
            <div
              className="inline-flex items-center gap-1 px-2 py-1 bg-background/80 backdrop-blur-sm border border-border/50 rounded-md cursor-pointer hover:bg-background/90 transition-colors"
              onClick={handleExpandClick}
            >
              <Search className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {selectedGroups.length} group{selectedGroups.length > 1 ? 's' : ''}
              </span>
              <ChevronDown className={cn(
                "h-3 w-3 text-muted-foreground transition-transform",
                isExpanded && "rotate-180"
              )} />
            </div>
          ) : (
            // Expanded badges view
            <>
              {selectedGroups.map((group) => (
                <Badge
                  key={group.id}
                  variant="secondary"
                  className="text-xs px-2 py-0.5 gap-1 pr-1 bg-background/80 backdrop-blur-sm border border-border/50 hover:bg-background/90 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: group.color ? `${group.color}20` : undefined,
                    borderColor: group.color || undefined,
                  }}
                >
                  {group.icon && <span>{group.icon}</span>}
                  <span className="max-w-[100px] truncate">{group.name}</span>
                  <button
                    onClick={(e) => handleBadgeRemove(group.id, e)}
                    className="ml-1 hover:bg-muted-foreground/20 rounded-full w-3 h-3 flex items-center justify-center transition-colors"
                    aria-label={`Remove ${group.name} group`}
                  >
                    <X className="h-2 w-2" />
                  </button>
                </Badge>
              ))}
              {selectedGroups.length > 2 && (
                <button
                  onClick={handleExpandClick}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors px-1"
                >
                  <ChevronDown className={cn(
                    "h-3 w-3 transition-transform",
                    isExpanded && "rotate-180"
                  )} />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}