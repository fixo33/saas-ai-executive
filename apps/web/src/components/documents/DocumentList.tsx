'use client';

import React from 'react';
import { useDocuments } from '@/lib/api/documents';
import { ProcessingStatus } from './ProcessingStatus';
import { Card } from '@/components/ui/card';
import { FileText, FileSpreadsheet, File as FileIcon } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const getFileIcon = (fileType: string) => {
  switch (fileType) {
    case 'pdf':
      return <FileText className="h-5 w-5 text-red-500" />;
    case 'xlsx':
      return <FileSpreadsheet className="h-5 w-5 text-green-500" />;
    case 'docx':
      return <FileIcon className="h-5 w-5 text-blue-500" />;
    default:
      return <FileIcon className="h-5 w-5 text-gray-500" />;
  }
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

export function DocumentList() {
  const { data, isLoading, error } = useDocuments();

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
        <p className="text-gray-500">No documents uploaded yet</p>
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
                  {format(new Date(document.upload_date), 'PPpp', { locale: es })}
                </p>
              </div>
            </div>
            <div className="flex-shrink-0 ml-4">
              <ProcessingStatus
                status={document.processing_status}
                errorMessage={document.error_message}
              />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
