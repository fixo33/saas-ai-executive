'use client';

import { useRef } from 'react';
import { useDeleteGroup } from '@/lib/api/document-groups';
import { DocumentGroup } from '@/lib/stores/documentGroupsStore';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/components/ui/use-toast';
import { Loader2, AlertTriangle, Trash2 } from 'lucide-react';

interface DeleteGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: DocumentGroup | undefined;
}

export function DeleteGroupModal({ isOpen, onClose, group }: DeleteGroupModalProps) {
  const deleteGroupMutation = useDeleteGroup();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const handleDelete = async () => {
    if (!group) return;

    try {
      await deleteGroupMutation.mutateAsync(group.id);

      toast({
        title: 'Group deleted',
        description: `Group "${group.name}" has been deleted successfully.`,
      });

      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete group',
        variant: 'destructive',
      });
    }
  };

  const isPending = deleteGroupMutation.isPending;

  // Focus management for accessibility
  const handleOpenChange = (open: boolean) => {
    if (!open && !isPending) {
      onClose();
    }
  };

  if (!group) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            Delete Group
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Are you sure you want to delete the group "{group.name}"?
            </AlertDescription>
          </Alert>

          <div className="text-sm text-gray-600 space-y-2">
            <p>
              <strong>This action cannot be undone.</strong>
            </p>
            <p>
              Documents in this group will not be deleted, they will just be removed from the group.
              You can find them in "All Documents".
            </p>
            {group.document_count > 0 && (
              <p>
                Currently, this group contains {group.document_count} document(s).
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button
              ref={closeButtonRef}
              variant="outline"
              disabled={isPending}
              aria-label="Cancel deletion"
            >
              Cancel
            </Button>
          </DialogClose>

          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
            className="flex items-center gap-2"
            aria-describedby={isPending ? 'delete-loading' : undefined}
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            Delete Group
          </Button>

          {isPending && (
            <p id="delete-loading" className="sr-only">
              Deleting group, please wait...
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}