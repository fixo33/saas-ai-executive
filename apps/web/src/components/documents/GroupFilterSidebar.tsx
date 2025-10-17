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
      <div className="p-4">
        <div className="text-sm text-red-600">
          Error loading groups: {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${isMobile ? 'h-full' : 'w-64'} bg-white border-r border-gray-200`}>
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Groups</h2>
          <Button
            onClick={onCreateGroup}
            size="sm"
            variant="outline"
            className="h-8 px-2"
            aria-label="Create new group"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1 h-[calc(100vh-200px)]">
        <div className="p-2">
          {/* All Documents option */}
          <Card
            className={`p-3 mb-2 cursor-pointer transition-colors hover:bg-gray-50 ${
              !selectedGroupId && !currentGroupId ? 'bg-blue-50 border-blue-200' : ''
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
                <Folder className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-900">
                  All Documents
                </span>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-gray-400 transition-transform ${
                  !selectedGroupId && !currentGroupId ? 'rotate-90' : ''
                }`}
              />
            </div>
          </Card>

          {/* Groups list */}
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="p-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-4 h-4 rounded" />
                    <Skeleton className="h-4 w-24 rounded" />
                    <Skeleton className="h-4 w-8 rounded ml-auto" />
                  </div>
                </Card>
              ))}
            </div>
          ) : data?.groups && data.groups.length > 0 ? (
            <div className="space-y-2">
              {data.groups.map((group) => {
                const isActive = selectedGroupId === group.id || currentGroupId === group.id;
                const groupColor = getGroupColor(group.color);

                return (
                  <Card
                    key={group.id}
                    className={`p-3 cursor-pointer transition-colors hover:bg-gray-50 ${
                      isActive ? 'bg-blue-50 border-blue-200' : ''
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
                          className="flex items-center justify-center w-4 h-4 rounded"
                          style={
                            group.color?.startsWith('#')
                              ? { backgroundColor: group.color }
                              : {}
                          }
                        >
                          <div
                            className={`${
                              group.color?.startsWith('#') ? 'text-white' : 'text-gray-600'
                            }`}
                          >
                            {getGroupIcon(group.icon)}
                          </div>
                        </div>

                        {/* Group name */}
                        <span className="text-sm font-medium text-gray-900 truncate">
                          {group.name}
                        </span>
                      </div>

                      {/* Document count and actions */}
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="text-xs"
                          style={{
                            backgroundColor: groupColor ? `${group.color}20` : undefined,
                            color: groupColor || undefined,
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
                                className="h-6 w-6 text-gray-400 hover:text-gray-600"
                                onClick={(e) => e.stopPropagation()}
                                aria-label="Group options"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {onEditGroup && (
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditGroup(group);
                                  }}
                                  className="flex items-center gap-2"
                                >
                                  <Edit className="w-4 h-4" />
                                  Edit Group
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
                                    className="flex items-center gap-2 text-red-600 focus:text-red-600"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Delete Group
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}

                        <ChevronRight
                          className={`w-4 h-4 text-gray-400 transition-transform ${
                            isActive ? 'rotate-90' : ''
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
            <div className="text-center py-8">
              <Folder className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-sm font-medium text-gray-900 mb-2">
                No groups yet
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Create your first group to organize documents
              </p>
              <Button
                onClick={onCreateGroup}
                size="sm"
                className="w-full"
                aria-label="Create first group"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Group
              </Button>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Loading overlay for mobile */}
      {isLoading && isMobile && (
        <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      )}
    </div>
  );
}