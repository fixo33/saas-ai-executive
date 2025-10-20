'use client';

import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Search, ChevronDown, FileText, Folder, Briefcase, Heart, Star, Tag, Archive, Inbox } from 'lucide-react';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { useChatStore } from '@/lib/stores/chatStore';
import { cn } from '@/lib/utils';

// Icon mapping for group icons
const iconMap: Record<string, React.ComponentType<any>> = {
  folder: Folder,
  briefcase: Briefcase,
  fileText: FileText,
  heart: Heart,
  star: Star,
  tag: Tag,
  archive: Archive,
  inbox: Inbox,
};

export function GroupSelector() {
  const { selectedGroupIds, setSelectedGroupIds } = useChatStore();
  const { data: groupsData, isLoading, error } = useDocumentGroups();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const groups = groupsData?.groups || [];

  // Helper function to get icon component by name
  const getGroupIcon = (iconName?: string) => {
    const IconComponent = iconMap[iconName || 'folder'] || Folder;
    return <IconComponent className="h-4 w-4" />;
  };

  // Filter groups based on search term
  const filteredGroups = groups.filter(group =>
    group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-3">
        <Skeleton className="h-8 w-32" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-3">
        <span className="text-sm text-muted-foreground">Error loading groups</span>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Slack-style compact selector */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 bg-card-glassmorphism/50 backdrop-blur-sm border border-border-glassmorphism/30 hover:bg-card-glassmorphism/70 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <Search className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm font-medium">
              {selectedGroupIds.length === 0
                ? "All docs"
                : `${selectedGroupIds.length} group${selectedGroupIds.length === 1 ? '' : 's'}`
              }
            </span>
            <ChevronDown className="h-3 w-3 ml-2 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-0" align="start" sideOffset={4}>
          <div className="p-3 border-b">
            {/* Search input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search groups..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-9 text-sm"
              />
            </div>
          </div>

          {/* Scrollable list */}
          <ScrollArea className="h-64">
            <div className="p-2">
              {/* "All documents" option */}
              <div className="flex items-center space-x-3 p-2 hover:bg-muted/30 rounded-lg cursor-pointer transition-colors">
                <Checkbox
                  id="all"
                  checked={selectedGroupIds.length === 0}
                  onCheckedChange={(checked) => handleGroupToggle('all', checked as boolean)}
                />
                <div className="flex-1 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label htmlFor="all" className="text-sm font-medium cursor-pointer">
                      All documents
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {groups.reduce((sum, g) => sum + (g.document_count || 0), 0)} documents total
                    </p>
                  </div>
                </div>
              </div>

              {/* Group list */}
              {filteredGroups.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  {searchTerm ? 'No groups found' : 'No groups created yet'}
                </div>
              ) : (
                filteredGroups.map((group) => (
                  <div
                    key={group.id}
                    className="flex items-center space-x-3 p-2 hover:bg-muted/30 rounded-lg cursor-pointer transition-colors"
                    onClick={() => handleGroupToggle(group.id, !selectedGroupIds.includes(group.id))}
                  >
                    <Checkbox
                      id={group.id}
                      checked={selectedGroupIds.includes(group.id)}
                      onCheckedChange={(checked) => handleGroupToggle(group.id, checked as boolean)}
                    />
                    <div className="flex-1 flex items-center gap-2">
                      <div className="flex items-center gap-2">
                        {group.color && (
                          <div
                            className="w-3 h-3 rounded-full border"
                            style={{ backgroundColor: group.color }}
                          />
                        )}
                        {group.icon && getGroupIcon(group.icon)}
                        {!group.color && !group.icon && <Folder className="h-4 w-4 text-muted-foreground" />}
                      </div>
                      <div>
                        <Label htmlFor={group.id} className="text-sm font-medium cursor-pointer">
                          {group.name}
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {group.document_count || 0} document{(group.document_count || 0) !== 1 ? 's' : ''}
                          {group.description && ` • ${group.description}`}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>

          {/* Footer with selected count */}
          {selectedGroupIds.length > 0 && (
            <div className="border-t p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {selectedGroupIds.length} group{selectedGroupIds.length === 1 ? '' : 's'} selected
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedGroupIds([])}
                  className="h-6 px-2 text-xs hover:bg-muted/50"
                >
                  Clear all
                </Button>
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {/* Small selected groups badges */}
      {/* {selectedGroupIds.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {selectedGroups.map((group) => (
            <Badge
              key={group.id}
              variant="secondary"
              className="text-xs px-2 py-0.5 gap-1 pr-1 bg-card-glassmorphism/30 backdrop-blur-sm border border-border-glassmorphism/20"
              style={{
                backgroundColor: group.color ? `${group.color}20` : undefined,
                borderColor: group.color || undefined,
              }}
            >
              {group.icon && <span className="text-sm">{getGroupIcon(group.icon)}</span>}
              {group.name}
              <button
                onClick={() => handleBadgeRemove(group.id)}
                className="ml-1 hover:bg-muted-foreground/20 rounded-full w-3 h-3 flex items-center justify-center transition-colors"
                aria-label={`Remove ${group.name} group`}
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      )} */}
    </div>
  );
}