'use client';

import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { useChatStore } from '@/lib/stores/chatStore';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Search, X, ChevronDown } from 'lucide-react';

interface InlineGroupSelectorProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  onCompositionStart?: () => void;
  onCompositionEnd?: () => void;
  placeholder?: string;
  disabled?: boolean;
}

export function InlineGroupSelector({
  value,
  onChange,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  placeholder,
  disabled
}: InlineGroupSelectorProps) {
  const { selectedGroupIds, setSelectedGroupIds } = useChatStore();
  const { data: groupsData, isLoading } = useDocumentGroups();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredGroups, setFilteredGroups] = useState<any[]>([]);
  const [cursorPosition, setCursorPosition] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const groups = groupsData?.groups || [];
  const selectedGroups = groups.filter(group => selectedGroupIds.includes(group.id));

  // Parse existing @mentions from input value
  const parseMentions = (text: string) => {
    const mentionRegex = /@(\w+(?:\s+\w+)*)/g;
    const mentions = [];
    let match;

    while ((match = mentionRegex.exec(text)) !== null) {
      const mentionText = match[1].toLowerCase();
      const matchedGroup = groups.find(g =>
        g.name.toLowerCase().includes(mentionText) ||
        g.name.toLowerCase() === mentionText
      );

      if (matchedGroup) {
        mentions.push({
          text: match[0],
          group: matchedGroup,
          start: match.index,
          end: match.index + match[0].length
        });
      }
    }

    return mentions;
  };

  // Handle input changes and detect @mentions
  const handleInputChange = (newValue: string) => {
    onChange(newValue);

    // Check if user is typing @
    const cursorPos = inputRef.current?.selectionStart || newValue.length;
    const beforeCursor = newValue.substring(0, cursorPos);
    const atMatch = beforeCursor.match(/@(\w*)$/);

    if (atMatch) {
      const searchTerm = atMatch[1].toLowerCase();
      const filtered = groups.filter(group =>
        group.name.toLowerCase().includes(searchTerm) &&
        !selectedGroupIds.includes(group.id)
      );

      setFilteredGroups(filtered);
      setShowSuggestions(true);
      setCursorPosition(0);
    } else {
      setShowSuggestions(false);
      setFilteredGroups([]);
    }
  };

  // Handle keyboard navigation in suggestions
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursorPosition(prev =>
          prev < filteredGroups.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursorPosition(prev => prev > 0 ? prev - 1 : 0);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setShowSuggestions(false);
        setFilteredGroups([]);
      } else if (e.key === 'Enter' && filteredGroups[cursorPosition]) {
        e.preventDefault();
        selectGroup(filteredGroups[cursorPosition]);
      } else {
        onKeyDown(e);
      }
    } else {
      onKeyDown(e);
    }
  };

  // Select a group from suggestions
  const selectGroup = (group: any) => {
    const cursorPos = inputRef.current?.selectionStart || 0;
    const beforeCursor = value.substring(0, cursorPos);
    const afterCursor = value.substring(cursorPos);

    // Find the @mention that triggered this
    const atMatch = beforeCursor.match(/@(\w*)$/);
    if (atMatch) {
      const newValue =
        beforeCursor.substring(0, beforeCursor.lastIndexOf('@')) +
        `@${group.name.toLowerCase()} ` +
        afterCursor;

      onChange(newValue);
      setSelectedGroupIds([...selectedGroupIds, group.id]);
      setShowSuggestions(false);
      setFilteredGroups([]);

      // Set cursor position after the mention
      setTimeout(() => {
        const newCursorPos = beforeCursor.lastIndexOf('@') + group.name.length + 2;
        inputRef.current?.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    }
  };

  // Remove a group selection
  const removeGroup = (groupId: string) => {
    const newSelectedIds = selectedGroupIds.filter(id => id !== groupId);
    setSelectedGroupIds(newSelectedIds);

    // Remove @mention from input if present
    const group = groups.find(g => g.id === groupId);
    if (group) {
      const mentionText = `@${group.name.toLowerCase()}`;
      const newValue = value.replace(mentionText, '').replace(/\s+/g, ' ').trim();
      onChange(newValue);
    }
  };

  // Get search scope text for display
  const getSearchScopeText = () => {
    if (selectedGroupIds.length === 0) {
      return "All documents";
    }
    return selectedGroups.map(g => g.name).join(', ');
  };

  // Handle initial value and @ detection
  useEffect(() => {
    handleInputChange(value);
  }, []); // Only run on mount

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
        setFilteredGroups([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative">
      {/* Input field with enhanced styling */}
      <div className="relative">
        {/* Search icon */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60">
          <Search className="h-4 w-4" />
        </div>

        {/* Main input */}
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={onCompositionStart}
          onCompositionEnd={onCompositionEnd}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 pl-10 pr-20 py-2 text-sm placeholder:text-muted-foreground/60"
          autoComplete="off"
          maxLength={2000}
        />

        {/* Search scope indicator */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          <div className="text-xs text-muted-foreground/60 max-w-32 truncate">
            {getSearchScopeText()}
          </div>
        </div>
      </div>

      {/* Selected groups badges */}
      {selectedGroups.length > 0 && (
        <div className="absolute bottom-full left-0 right-0 mb-2 flex flex-wrap gap-1">
          {selectedGroups.map((group) => (
            <Badge
              key={group.id}
              variant="secondary"
              className="gap-1 pr-1 text-xs"
              style={{
                backgroundColor: group.color ? `${group.color}20` : undefined,
                borderColor: group.color || undefined,
                borderWidth: '1px'
              }}
            >
              {group.icon && <span>{group.icon}</span>}
              {group.name}
              <button
                onClick={() => removeGroup(group.id)}
                className="ml-1 text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${group.name} group`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Suggestions dropdown */}
      {showSuggestions && filteredGroups.length > 0 && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-background/95 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg z-50">
          <div className="p-1">
            {filteredGroups.map((group, index) => (
              <div
                key={group.id}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded cursor-pointer transition-colors",
                  index === cursorPosition
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted/50"
                )}
                onClick={() => selectGroup(group)}
              >
                {group.color && (
                  <div
                    className="w-3 h-3 rounded-full border"
                    style={{ backgroundColor: group.color }}
                  />
                )}
                {group.icon && <span className="text-sm">{group.icon}</span>}
                <div className="flex-1">
                  <div className="text-sm font-medium">{group.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {group.document_count || 0} documents
                  </div>
                </div>
                <kbd className="px-1.5 py-0.5 bg-muted/50 rounded text-xs">
                  @{group.name.toLowerCase()}
                </kbd>
              </div>
            ))}
          </div>

          {/* Help text */}
          <div className="border-t border-border/50 px-3 py-2 bg-muted/30">
            <div className="text-xs text-muted-foreground">
              <kbd className="px-1 py-0.5 bg-muted/50 rounded text-xs">↑↓</kbd> navigate •
              <kbd className="px-1 py-0.5 bg-muted/50 rounded text-xs ml-1">Enter</kbd> select •
              <kbd className="px-1 py-0.5 bg-muted/50 rounded text-xs ml-1">Esc</kbd> close
            </div>
          </div>
        </div>
      )}

      {/* Empty state for suggestions */}
      {showSuggestions && filteredGroups.length === 0 && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-background/95 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg z-50">
          <div className="p-3 text-center">
            <div className="text-sm text-muted-foreground">
              No groups found matching "{value.split('@').pop()?.trim()}"
            </div>
          </div>
        </div>
      )}

      {/* Helper text when no @ is typed */}
      {!showSuggestions && !value.includes('@') && (
        <div className="absolute bottom-full left-0 right-0 mb-1 text-xs text-muted-foreground/60">
          Type @ to select document groups
        </div>
      )}
    </div>
  );
}