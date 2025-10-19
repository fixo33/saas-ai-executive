'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useChatStore } from '@/lib/stores/chatStore';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, X, ChevronDown, Folder } from 'lucide-react';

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{id: string, name: string, mention: string, description?: string}>>([]);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [mentionStartIndex, setMentionStartIndex] = useState(-1);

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

  // Handle input change with @ detection
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const newCursorPosition = e.target.selectionStart || 0;

    onChange(newValue);
    setCursorPosition(newCursorPosition);

    // Find @ symbol before cursor
    let atPosition = -1;
    for (let i = newCursorPosition - 1; i >= 0; i--) {
      if (newValue[i] === '@') {
        atPosition = i;
        break;
      }
      if (newValue[i] === ' ' || newValue[i] === '\n') {
        break;
      }
    }

    if (atPosition !== -1) {
      const searchText = newValue.substring(atPosition + 1, newCursorPosition).toLowerCase();

      if (searchText.length >= 1) {
        const filteredGroups = groups.filter(group =>
          group.name.toLowerCase().includes(searchText) &&
          (group.description?.toLowerCase().includes(searchText) || false)
        );

        const newSuggestions = filteredGroups.map(group => ({
          id: group.id,
          name: group.name,
          mention: `@${group.name}`,
          description: group.description
        }));

        setSuggestions(newSuggestions);
        setShowSuggestions(true);
        setMentionStartIndex(atPosition);
      } else {
        // Show all groups when just @ is typed
        const allSuggestions = groups.map(group => ({
          id: group.id,
          name: group.name,
          mention: `@${group.name}`,
          description: group.description
        }));
        setSuggestions(allSuggestions);
        setShowSuggestions(true);
        setMentionStartIndex(atPosition);
      }
    } else {
      setShowSuggestions(false);
      setMentionStartIndex(-1);
    }
  };

  // Handle suggestion selection
  const selectSuggestion = (suggestion: {id: string, name: string, mention: string}) => {
    if (mentionStartIndex === -1) return;

    const beforeMention = value.substring(0, mentionStartIndex);
    const afterMention = value.substring(cursorPosition);
    const newValue = `${beforeMention}${suggestion.mention} ${afterMention}`;

    onChange(newValue);
    setShowSuggestions(false);
    setMentionStartIndex(-1);

    // Focus back to textarea after selection
    setTimeout(() => {
      const newCursorPosition = beforeMention.length + suggestion.mention.length + 1;
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(newCursorPosition, newCursorPosition);
    }, 0);
  };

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

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSuggestions) {
      if (e.key === 'Escape') {
        setShowSuggestions(false);
        setMentionStartIndex(-1);
        return;
      }
      // Add other keyboard navigation for suggestions if needed
    }

    onKeyDown(e);
  };

  // Get selected groups information
  const selectedGroups = groups.filter(group => selectedGroupIds.includes(group.id));
  const showCompactView = selectedGroups.length > 2 && !isExpanded;

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        {/* Textarea with no focus border */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onCompositionStart={onCompositionStart}
          onCompositionEnd={onCompositionEnd}
          disabled={disabled}
          className={cn(
            "w-full min-h-[40px] max-h-[120px] px-3 py-2 resize-none",
            "border-0 bg-transparent shadow-none",
            "focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0",
            "text-sm placeholder:text-muted-foreground/40",
            "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-muted/20"
          )}
          placeholder=""
          rows={1}
          style={{
            overflow: 'hidden',
            height: 'auto'
          }}
          onInput={(e) => {
            const target = e.target as HTMLTextAreaElement;
            target.style.height = 'auto';
            target.style.height = `${target.scrollHeight}px`;
          }}
        />

        {/* Selected groups display */}
        {selectedGroups.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 z-10">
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
              <div className="flex flex-wrap gap-1">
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
              </div>
            )}
          </div>
        )}

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute bottom-full left-0 mb-2 z-50">
            <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg min-w-[200px] max-w-[300px]">
              <ScrollArea className="h-48">
                <div className="p-1">
                  {suggestions.map((suggestion) => {
                    const group = groups.find(g => g.id === suggestion.id);
                    return (
                      <div
                        key={suggestion.id}
                        className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded cursor-pointer transition-colors"
                        onClick={() => selectSuggestion(suggestion)}
                      >
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {group?.color && (
                            <div
                              className="w-3 h-3 rounded-full border"
                              style={{ backgroundColor: group.color }}
                            />
                          )}
                          {group?.icon && <span className="text-sm">{group.icon}</span>}
                          {!group?.color && !group?.icon && <Folder className="h-4 w-4 text-muted-foreground" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{suggestion.mention}</div>
                          {suggestion.description && (
                            <div className="text-xs text-muted-foreground truncate">
                              {suggestion.description}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}