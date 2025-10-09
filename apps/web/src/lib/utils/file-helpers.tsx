import React from 'react';
import { FileText, FileSpreadsheet, FileCode2, File as FileIcon } from 'lucide-react';

/**
 * Format file size in bytes to human-readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Get file extension from filename (including the dot)
 */
export const getFileExtension = (filename: string): string => {
  return filename.substring(filename.lastIndexOf('.')).toLowerCase();
};

/**
 * Get file type icon based on file extension or file type
 */
export const getFileIcon = (fileTypeOrExtension: string) => {
  const normalized = fileTypeOrExtension.toLowerCase().replace('.', '');

  switch (normalized) {
    case 'pdf':
      return <FileText className="h-5 w-5 text-red-500" />;
    case 'xlsx':
      return <FileSpreadsheet className="h-5 w-5 text-green-500" />;
    case 'docx':
      return <FileCode2 className="h-5 w-5 text-blue-500" />;
    default:
      return <FileIcon className="h-5 w-5 text-gray-500" />;
  }
};
