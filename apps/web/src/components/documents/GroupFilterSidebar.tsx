'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { useDocumentGroupsStore, DocumentGroup } from '@/lib/stores/documentGroupsStore';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Plus,
  Folder,
  Briefcase,
  FileText,
  Heart,
  Star,
  Tag,
  Archive,
  Inbox,
  ChevronRight,
  Loader2,
  Edit,
  Trash2,
  MoreHorizontal,
} from 'lucide-react';

interface GroupFilterSidebarProps {
  onCreateGroup: () => void;
  onEditGroup?: (group: DocumentGroup) => void;
  onDeleteGroup?: (group: DocumentGroup) => void;
  isMobile?: boolean;
  onMobileClose?: () => void;
}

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

export function GroupFilterSidebar({
  onCreateGroup,
  onEditGroup,
  onDeleteGroup,
  isMobile = false,
  onMobileClose,
}: GroupFilterSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, isLoading, error } = useDocumentGroups();
  const { selectedGroupId, setSelectedGroup } = useDocumentGroupsStore();

  // Get current group from URL
  const currentGroupId = searchParams?.get('group');

  const handleGroupSelect = (groupId: string | null) => {
    setSelectedGroup(groupId);

    if (groupId) {
      router.push(`/documents?group=${groupId}`);
    } else {
      router.push('/documents');
    }

    // Close mobile sidebar after selection
    if (isMobile && onMobileClose) {
      onMobileClose();
    }
  };

  const getGroupIcon = (iconName?: string) => {
    const IconComponent = iconMap[iconName || 'folder'] || Folder;
    return <IconComponent className="w-4 h-4" />;
  };

  const getGroupColor = (color?: string) => {
    if (!color) return 'bg-gray-500';
    // Check if it's a valid hex color
    if (color.startsWith('#')) {
      return '';
    }
    return color;
  };

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-medium text-red-900">Error loading groups</h3>
              <p className="text-xs text-red-700 mt-1">{error.message}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${isMobile ? 'w-full h-full' : 'w-72 min-w-72'} bg-background border-r flex flex-col`}>
      <div className="p-6 border-b bg-muted/30">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-foreground tracking-tight">Groups</h2>
          <Button
            onClick={onCreateGroup}
            size="sm"
            variant="outline"
            className="h-9 px-3 hover:bg-muted transition-colors"
            aria-label="Create new group"
          >
            <Plus className="w-4 h-4 mr-1" />
            {isMobile ? '' : 'New'}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">Organize your documents by categories</p>
      </div>

      <ScrollArea className="flex-1 h-[calc(100vh-200px)]">
        <div className="p-2">
          {/* All Documents option */}
          <Card
            className={`p-4 mb-3 cursor-pointer transition-all duration-200 hover:shadow-md hover:scale-[1.02] ${
              !selectedGroupId && !currentGroupId
                ? 'bg-primary/10 border-primary/30 shadow-sm'
                : 'hover:bg-muted/50 border'
            }`}
            onClick={() => handleGroupSelect(null)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleGroupSelect(null);
              }
            }}
            aria-label="Show all documents"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  !selectedGroupId && !currentGroupId
                    ? 'bg-primary/20 text-primary'
                    : 'bg-muted text-muted-foreground'
                }`}>
                  <Folder className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-base font-semibold text-foreground">
                    All Documents
                  </span>
                  <span className="text-xs text-muted-foreground">
                    View all your documents
                  </span>
                </div>
              </div>
              <ChevronRight
                className={`w-5 h-5 text-muted-foreground transition-all duration-200 ${
                  !selectedGroupId && !currentGroupId ? 'rotate-90 text-primary' : ''
                }`}
              />
            </div>
          </Card>

          {/* Groups list */}
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="p-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-9 h-9 rounded-lg" />
                    <div className="flex-1 min-w-0">
                      <Skeleton className="h-4 w-32 rounded mb-2" />
                      <Skeleton className="h-3 w-20 rounded" />
                    </div>
                    <Skeleton className="h-6 w-8 rounded" />
                    <Skeleton className="w-5 h-5 rounded" />
                  </div>
                </Card>
              ))}
            </div>
          ) : data?.groups && data.groups.length > 0 ? (
            <div className="space-y-3">
              {data.groups.map((group) => {
                const isActive = selectedGroupId === group.id || currentGroupId === group.id;
                const groupColor = getGroupColor(group.color);

                return (
                  <Card
                    key={group.id}
                    className={`p-4 cursor-pointer transition-all duration-200 hover:shadow-md hover:scale-[1.02] ${
                      isActive
                        ? 'bg-primary/10 border-primary/30 shadow-sm'
                        : 'hover:bg-muted/50 border'
                    }`}
                    onClick={() => handleGroupSelect(group.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleGroupSelect(group.id);
                      }
                    }}
                    aria-label={`Filter by ${group.name} group`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {/* Group icon with color */}
                        <div
                          className={`flex items-center justify-center w-9 h-9 rounded-lg transition-colors ${
                            isActive ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                          }`}
                          style={
                            group.color?.startsWith('#')
                              ? { backgroundColor: group.color }
                              : {}
                          }
                        >
                          <div
                            className={`${
                              group.color?.startsWith('#') ? 'text-white' : ''
                            }`}
                          >
                            {getGroupIcon(group.icon)}
                          </div>
                        </div>

                        {/* Group name */}
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-base font-semibold text-foreground truncate">
                            {group.name}
                          </span>
                          {group.description && (
                            <span className="text-xs text-muted-foreground truncate">
                              {group.description}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Document count and actions */}
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className={`text-xs font-medium px-2 py-1 ${
                            isActive
                              ? 'bg-primary/20 text-primary border-primary/30'
                              : 'bg-muted text-muted-foreground border'
                          }`}
                          style={{
                            backgroundColor: groupColor && !isActive ? `${group.color}20` : undefined,
                            color: groupColor && !isActive ? groupColor : undefined,
                            borderColor: groupColor && !isActive ? groupColor : undefined,
                          }}
                        >
                          {group.document_count}
                        </Badge>

                        {/* Edit/Delete dropdown */}
                        {(onEditGroup || onDeleteGroup) && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
                                onClick={(e) => e.stopPropagation()}
                                aria-label="Group options"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              {onEditGroup && (
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditGroup(group);
                                  }}
                                  className="flex items-center gap-2 py-2 px-3"
                                >
                                  <Edit className="w-4 h-4 text-muted-foreground" />
                                  <span className="text-sm">Edit Group</span>
                                </DropdownMenuItem>
                              )}
                              {onDeleteGroup && (
                                <>
                                  {onEditGroup && <DropdownMenuSeparator />}
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteGroup(group);
                                    }}
                                    className="flex items-center gap-2 py-2 px-3 text-destructive focus:text-destructive focus:bg-destructive/10"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    <span className="text-sm">Delete Group</span>
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}

                        <ChevronRight
                          className={`w-5 h-5 text-muted-foreground transition-all duration-200 ${
                            isActive ? 'rotate-90 text-primary' : ''
                          }`}
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            /* Empty state */
            <div className="text-center py-12 px-6">
              <div className="w-20 h-20 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Folder className="w-10 h-10 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No groups yet
              </h3>
              <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                Create your first group to start organizing your documents efficiently
              </p>
              <Button
                onClick={onCreateGroup}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3 shadow-lg hover:shadow-xl transition-all duration-200"
                aria-label="Create first group"
              >
                <Plus className="w-5 h-5 mr-2" />
                Create Your First Group
              </Button>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Loading overlay for mobile */}
      {isLoading && isMobile && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="text-sm text-gray-600 font-medium">Loading groups...</span>
          </div>
        </div>
      )}
    </div>
  );
}