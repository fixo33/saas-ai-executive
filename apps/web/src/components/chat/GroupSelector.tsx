'use client';

import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { useChatStore } from '@/lib/stores/chatStore';
import { cn } from '@/lib/utils';

export function GroupSelector() {
  const { selectedGroupIds, setSelectedGroupIds } = useChatStore();
  const { data: groupsData, isLoading, error } = useDocumentGroups();
  const [isOpen, setIsOpen] = useState(false);

  const groups = groupsData?.groups || [];

  const handleGroupToggle = (groupId: string, checked: boolean) => {
    if (groupId === 'all') {
      // "All documents" option clears selection
      setSelectedGroupIds([]);
      setIsOpen(false);
      return;
    }

    let newSelectedGroupIds: string[];

    if (checked) {
      newSelectedGroupIds = [...selectedGroupIds, groupId];
    } else {
      newSelectedGroupIds = selectedGroupIds.filter(id => id !== groupId);
    }

    setSelectedGroupIds(newSelectedGroupIds);
  };

  const handleBadgeRemove = (groupId: string) => {
    setSelectedGroupIds(selectedGroupIds.filter(id => id !== groupId));
  };

  const selectedGroups = groups.filter(group => selectedGroupIds.includes(group.id));
  const searchScopeText = selectedGroupIds.length === 0
    ? "All documents"
    : selectedGroups.map(g => g.name).join(', ');

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-3 border-b">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-8 w-32" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 p-3 border-b">
        <Label className="text-sm font-medium">🔍 Search in:</Label>
        <span className="text-sm text-muted-foreground">Error loading groups</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 p-3 border-b">
      {/* Search scope indicator */}
      <div className="flex items-center gap-2">
        <Label className="text-sm font-medium">🔍 Searching in:</Label>
        <span className="text-sm text-muted-foreground">{searchScopeText}</span>
      </div>

      {/* Group selector dropdown */}
      <div className="flex items-center gap-2">
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              {selectedGroupIds.length === 0
                ? "All documents ▼"
                : `${selectedGroupIds.length} group${selectedGroupIds.length === 1 ? '' : 's'} ▼`}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-0" align="start">
            <ScrollArea className="h-64">
              <div className="p-2">
                {/* "All documents" option */}
                <div className="flex items-center space-x-2 p-2 hover:bg-accent rounded cursor-pointer">
                  <Checkbox
                    id="all"
                    checked={selectedGroupIds.length === 0}
                    onCheckedChange={(checked) => handleGroupToggle('all', checked as boolean)}
                  />
                  <Label htmlFor="all" className="text-sm font-medium cursor-pointer flex-1">
                    All documents
                  </Label>
                </div>

                {/* Group list */}
                {groups.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    No groups created yet
                  </div>
                ) : (
                  groups.map((group) => (
                    <div
                      key={group.id}
                      className="flex items-center space-x-2 p-2 hover:bg-accent rounded cursor-pointer"
                    >
                      <Checkbox
                        id={group.id}
                        checked={selectedGroupIds.includes(group.id)}
                        onCheckedChange={(checked) => handleGroupToggle(group.id, checked as boolean)}
                      />
                      <Label
                        htmlFor={group.id}
                        className="text-sm font-medium cursor-pointer flex-1 flex items-center gap-2"
                      >
                        {group.color && (
                          <div
                            className="w-3 h-3 rounded-full border"
                            style={{ backgroundColor: group.color }}
                          />
                        )}
                        {group.icon && <span>{group.icon}</span>}
                        {group.name}
                        <span className="text-xs text-muted-foreground ml-auto">
                          {group.document_count || 0} docs
                        </span>
                      </Label>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </PopoverContent>
        </Popover>

        {/* Selected group badges */}
        <div className="flex flex-wrap gap-1">
          {selectedGroups.map((group) => (
            <Badge
              key={group.id}
              variant="secondary"
              className="gap-1 pr-1"
              style={{
                backgroundColor: group.color ? `${group.color}20` : undefined,
                borderColor: group.color || undefined,
                borderWidth: '1px'
              }}
            >
              {group.icon && <span>{group.icon}</span>}
              {group.name}
              <button
                onClick={() => handleBadgeRemove(group.id)}
                className="ml-1 text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${group.name} group`}
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}