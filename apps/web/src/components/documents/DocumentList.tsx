'use client';

import React, { useState } from 'react';
import { useTranslations, useFormatter } from 'next-intl';
import { useDocuments, useDeleteDocument } from '@/lib/api/documents';
import { useRemoveDocumentFromGroup } from '@/lib/api/document-groups';
import { useDocumentGroupsStore } from '@/lib/stores/documentGroupsStore';
import { useDocumentStatusPolling } from '@/lib/hooks/useDocumentStatusPolling';
import { ProcessingStatus } from './ProcessingStatus';
import { AssignToGroupModal } from './AssignToGroupModal';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { formatFileSize, getFileIcon } from '@/lib/utils/file-helpers';
import { Trash2, X, FolderPlus, RefreshCw } from 'lucide-react';
import { Document, DocumentGroup } from '@saas-ai-executive/shared';

interface DocumentListProps {
  selectedGroupId?: string | null;
}

export function DocumentList({ selectedGroupId }: DocumentListProps) {
  const t = useTranslations('documents');
  const format = useFormatter();
  const { data, isLoading, error } = useDocuments();
  const deleteDocument = useDeleteDocument();
  const removeDocumentFromGroup = useRemoveDocumentFromGroup();
  const { selectedGroupId: storeSelectedGroupId } = useDocumentGroupsStore();

  // Monitor document processing status for polling behavior
  const { shouldPoll, processingCount } = useDocumentStatusPolling(data?.documents);

  // State for multi-select
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // Use the selectedGroupId from props or store
  const activeGroupId = selectedGroupId || storeSelectedGroupId;

  // Filter documents by selected group
  const filteredDocuments = data?.documents.filter(document => {
    if (!activeGroupId) return true; // Show all documents if no group selected
    return document.groups && document.groups.some((group: DocumentGroup) => group.id === activeGroupId);
  }) || [];

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} variant="glass" className="p-4">
            <div className="flex items-center justify-between animate-pulse">
              <div className="flex items-center space-x-3 flex-1">
                <div className="w-5 h-5 bg-muted rounded" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-1/2" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              </div>
              <div className="w-20 h-6 bg-muted rounded" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card variant="glass" className="p-8 text-center">
        <p className="text-red-500">Error loading documents: {error.message}</p>
      </Card>
    );
  }

  // Handler functions
  const handleDocumentSelect = (documentId: string, checked: boolean) => {
    if (checked) {
      setSelectedDocumentIds(prev => [...prev, documentId]);
    } else {
      setSelectedDocumentIds(prev => prev.filter(id => id !== documentId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedDocumentIds(filteredDocuments.map(doc => doc.id));
    } else {
      setSelectedDocumentIds([]);
    }
  };

  const handleRemoveFromGroup = async (documentId: string, groupId: string) => {
    try {
      await removeDocumentFromGroup.mutateAsync({
        documentId,
        groupId,
      });
    } catch (error) {
      // Error is handled by the mutation hook
    }
  };

  if (!data || data.documents.length === 0) {
    return (
      <Card variant="glass" className="p-8 text-center">
        <p className="text-muted-foreground">{t('list.empty')}</p>
      </Card>
    );
  }

  if (filteredDocuments.length === 0) {
    return (
      <Card variant="glass" className="p-8 text-center">
        <p className="text-muted-foreground">
          {activeGroupId
            ? 'No documents in this group. Add documents from "All Documents" view.'
            : t('list.empty')
          }
        </p>
      </Card>
    );
  }

  const allSelected = selectedDocumentIds.length === filteredDocuments.length && filteredDocuments.length > 0;
  const someSelected = selectedDocumentIds.length > 0;

  return (
    <>
      {/* Polling status indicator */}
      {shouldPoll && (
        <Card variant="glass" className="p-3 mb-4 bg-blue-50 border-blue-200">
          <div className="flex items-center gap-2 text-sm text-blue-700">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>
              Checking status for {processingCount} processing document{processingCount !== 1 ? 's' : ''}...
            </span>
          </div>
        </Card>
      )}

      {/* Multi-select toolbar */}
      {someSelected && (
        <Card variant="glass" className="p-3 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                {selectedDocumentIds.length} document{selectedDocumentIds.length !== 1 ? 's' : ''} selected
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleSelectAll(false)}
              >
                Clear selection
              </Button>
            </div>
            <Button
              size="sm"
              onClick={() => setIsAssignModalOpen(true)}
              className="flex items-center gap-2"
            >
              <FolderPlus className="w-4 h-4" />
              Add to Group
            </Button>
          </div>
        </Card>
      )}

      {/* Select all checkbox */}
      <Card variant="glass" className="p-3 mb-4">
        <div className="flex items-center space-x-3">
          <Checkbox
            id="select-all-documents"
            checked={allSelected}
            onCheckedChange={handleSelectAll}
            aria-label="Select all documents"
          />
          <label
            htmlFor="select-all-documents"
            className="text-sm font-medium cursor-pointer flex-1"
          >
            Select All Documents
          </label>
          <span className="text-xs text-muted-foreground">
            {selectedDocumentIds.length} of {filteredDocuments.length} selected
          </span>
        </div>
      </Card>

      {/* Documents list */}
      <div className="space-y-3">
        {filteredDocuments.map((document) => {
          const isSelected = selectedDocumentIds.includes(document.id);

          return (
            <Card
              key={document.id}
              variant="glass"
              className={`p-4 transition-colors ${
                isSelected ? 'bg-blue-50 border-blue-200' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  {/* Multi-select checkbox */}
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) => handleDocumentSelect(document.id, checked as boolean)}
                    aria-label={`Select ${document.filename}`}
                  />

                  <div className="flex-shrink-0">{getFileIcon(document.file_type)}</div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {document.filename}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(document.file_size_bytes)} • {' '}
                      {format.dateTime(new Date(document.upload_date), {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>

                    {/* Group badges */}
                    {document.groups && document.groups.length > 0 && (
                      <div className="flex items-center gap-1 mt-2 flex-wrap">
                        {document.groups.map((group: DocumentGroup) => (
                          <Badge
                            key={group.id}
                            variant="secondary"
                            className="text-xs flex items-center gap-1 group/badge"
                            style={{
                              backgroundColor: group.color ? `${group.color}20` : undefined,
                              color: group.color || undefined,
                            }}
                          >
                            <span className="truncate max-w-[100px]">{group.name}</span>
                            {!activeGroupId && (
                              <button
                                onClick={() => handleRemoveFromGroup(document.id, group.id)}
                                className="opacity-0 group-hover/badge:opacity-100 transition-opacity hover:bg-red-500/20 rounded-full p-0.5"
                                title={`Remove from ${group.name}`}
                                aria-label={`Remove from ${group.name} group`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  <ProcessingStatus
                    status={document.processing_status}
                    errorMessage={document.error_message}
                  />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                        title="Delete document"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-background">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-foreground">{t('list.delete.title')}</AlertDialogTitle>
                        <AlertDialogDescription className="text-muted-foreground">
                          {t('list.delete.description', { filename: document.filename })}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t('list.delete.cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteDocument.mutate(document.id)}
                          className="bg-red-500 hover:bg-red-600 text-white"
                          disabled={deleteDocument.isPending}
                        >
                          {deleteDocument.isPending ? t('list.delete.deleting') : t('list.delete.confirm')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Assign to Group Modal */}
      <AssignToGroupModal
        isOpen={isAssignModalOpen}
        onClose={() => {
          setIsAssignModalOpen(false);
          setSelectedDocumentIds([]);
        }}
        documentIds={selectedDocumentIds}
        documentCount={selectedDocumentIds.length}
      />
    </>
  );
}
