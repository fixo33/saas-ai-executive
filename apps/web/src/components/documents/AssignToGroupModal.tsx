'use client';

import { useState } from 'react';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { useAssignDocumentsToGroups } from '@/lib/api/document-groups';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/components/ui/use-toast';
import { Loader2, Folder, CheckSquare } from 'lucide-react';

interface AssignToGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentIds: string[];
  documentCount: number;
}

export function AssignToGroupModal({
  isOpen,
  onClose,
  documentIds,
  documentCount,
}: AssignToGroupModalProps) {
  const { data: groupsData, isLoading: groupsLoading } = useDocumentGroups();
  const assignDocumentsMutation = useAssignDocumentsToGroups();

  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);

  // Reset selected groups when modal opens
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
      setSelectedGroupIds([]);
    }
  };

  const handleGroupToggle = (groupId: string, checked: boolean) => {
    if (checked) {
      setSelectedGroupIds(prev => [...prev, groupId]);
    } else {
      setSelectedGroupIds(prev => prev.filter(id => id !== groupId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && groupsData?.groups) {
      setSelectedGroupIds(groupsData.groups.map(g => g.id));
    } else {
      setSelectedGroupIds([]);
    }
  };

  const handleAssign = async () => {
    if (selectedGroupIds.length === 0) {
      toast({
        title: 'No groups selected',
        description: 'Please select at least one group to assign documents to.',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Assign each document to selected groups
      const assignPromises = documentIds.map(documentId =>
        assignDocumentsMutation.mutateAsync({
          documentId,
          groupIds: selectedGroupIds,
        })
      );

      await Promise.all(assignPromises);

      toast({
        title: 'Documents assigned',
        description: `${documentCount} document(s) have been assigned to ${selectedGroupIds.length} group(s).`,
      });

      onClose();
      setSelectedGroupIds([]);
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to assign documents to groups',
        variant: 'destructive',
      });
    }
  };

  const isPending = assignDocumentsMutation.isPending;
  const hasGroups = groupsData?.groups && groupsData.groups.length > 0;
  const allSelected = hasGroups && selectedGroupIds.length === groupsData.groups.length;
  const someSelected = selectedGroupIds.length > 0;

  const getGroupIcon = (_icon?: string) => {
    // Simple icon mapping for display
    return <Folder className="w-4 h-4" />;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5" />
            Assign Documents to Groups
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 min-h-0">
          <div className="text-sm text-gray-600">
            Assign {documentCount} document{documentCount !== 1 ? 's' : ''} to groups:
          </div>

          {groupsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span className="ml-2 text-sm text-gray-600">Loading groups...</span>
            </div>
          ) : hasGroups ? (
            <>
              {/* Select All option */}
              <div className="flex items-center space-x-2 p-2 border rounded">
                <Checkbox
                  id="select-all"
                  checked={allSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all groups"
                />
                <label
                  htmlFor="select-all"
                  className="text-sm font-medium cursor-pointer flex-1"
                >
                  Select All Groups
                </label>
                <span className="text-xs text-gray-500">
                  {selectedGroupIds.length} of {groupsData.groups.length} selected
                </span>
              </div>

              {/* Groups list */}
              <div className="group-list-container border rounded-lg bg-gray-50/50 flex-1 min-h-0">
                <ScrollArea className="h-full w-full max-h-[50vh] overflow-y-auto">
                  <div className="p-2 space-y-2">
                  {groupsData.groups.map((group) => {
                    const isSelected = selectedGroupIds.includes(group.id);

                    return (
                      <div
                        key={group.id}
                        className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors bg-white ${
                          isSelected
                            ? 'bg-blue-50 border-blue-200'
                            : 'border-gray-200 hover:bg-accent hover:text-accent-foreground hover:border-accent'
                        }`}
                      >
                        <Checkbox
                          id={`group-${group.id}`}
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            handleGroupToggle(group.id, checked as boolean)
                          }
                          aria-label={`Select ${group.name} group`}
                        />

                        {/* Group icon with color */}
                        <div
                          className="flex items-center justify-center w-8 h-8 rounded flex-shrink-0"
                          style={
                            group.color?.startsWith('#')
                              ? { backgroundColor: group.color }
                              : {}
                          }
                        >
                          <div
                            className={
                              group.color?.startsWith('#') ? 'text-white' : 'text-gray-600'
                            }
                          >
                            {getGroupIcon(group.icon)}
                          </div>
                        </div>

                        {/* Group info */}
                        <div className="flex-1 min-w-0">
                          <label
                            htmlFor={`group-${group.id}`}
                            className="text-sm font-medium text-gray-900 cursor-pointer block truncate"
                          >
                            {group.name}
                          </label>
                          {group.description && (
                            <p className="text-xs text-gray-500 truncate">
                              {group.description}
                            </p>
                          )}
                          <p className="text-xs text-gray-400">
                            {group.document_count} document{group.document_count !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </ScrollArea>
              </div>
            </>
          ) : (
            /* No groups state */
            <div className="text-center py-8">
              <Folder className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-sm font-medium text-gray-900 mb-2">
                No groups available
              </h3>
              <p className="text-xs text-gray-500">
                Create groups first to assign documents to them.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>

          <Button
            onClick={handleAssign}
            disabled={isPending || !someSelected || !hasGroups}
            aria-describedby={isPending ? 'assign-loading' : undefined}
          >
            {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Assign to {selectedGroupIds.length} group{selectedGroupIds.length !== 1 ? 's' : ''}
          </Button>

          {isPending && (
            <p id="assign-loading" className="sr-only">
              Assigning documents to groups, please wait...
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}