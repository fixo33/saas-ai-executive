'use client';

import React from 'react';
import { useTranslations, useFormatter } from 'next-intl';
import { useDocuments, useDeleteDocument } from '@/lib/api/documents';
import { ProcessingStatus } from './ProcessingStatus';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { formatFileSize, getFileIcon } from '@/lib/utils/file-helpers';
import { Trash2 } from 'lucide-react';

export function DocumentList() {
  const t = useTranslations('documents');
  const format = useFormatter();
  const { data, isLoading, error } = useDocuments();
  const deleteDocument = useDeleteDocument();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-4">
            <div className="flex items-center justify-between animate-pulse">
              <div className="flex items-center space-x-3 flex-1">
                <div className="w-5 h-5 bg-gray-200 rounded" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                </div>
              </div>
              <div className="w-20 h-6 bg-gray-200 rounded" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-8 text-center">
        <p className="text-red-600">Error loading documents: {error.message}</p>
      </Card>
    );
  }

  if (!data || data.documents.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-gray-500">{t('list.empty')}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {data.documents.map((document) => (
        <Card key={document.id} className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <div className="flex-shrink-0">{getFileIcon(document.file_type)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {document.filename}
                </p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(document.file_size_bytes)} • {' '}
                  {format.dateTime(new Date(document.upload_date), {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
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
                    className="h-8 w-8 text-gray-500 hover:text-red-600 hover:bg-red-50"
                    title="Delete document"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('list.delete.title')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('list.delete.description', { filename: document.filename })}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('list.delete.cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteDocument.mutate(document.id)}
                      className="bg-red-600 hover:bg-red-700"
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
      ))}
    </div>
  );
}
