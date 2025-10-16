'use client';

import React, { useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { useUploadDocument } from '@/lib/api/documents';
import { useUsageRefresh } from '@/lib/hooks/useUsageRefresh';
import { formatFileSize, getFileExtension, getFileIcon } from '@/lib/utils/file-helpers';
import { EnhancedApiError } from '@/lib/api/api-client';

// Constants
const MAX_FILE_SIZE_MB = 10;
const ALLOWED_FILE_TYPES = ['.pdf', '.docx', '.xlsx'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

// Types
interface ValidationError {
  filename: string;
  message: string;
}

// Helper Functions
const validateFileType = (file: File): boolean => {
  const extension = getFileExtension(file.name);
  const mimeTypeValid = ALLOWED_MIME_TYPES.includes(file.type);
  const extensionValid = ALLOWED_FILE_TYPES.includes(extension);
  return mimeTypeValid && extensionValid;
};

const validateFileSize = (file: File): boolean => {
  const maxSizeBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
  return file.size <= maxSizeBytes;
};

export function DocumentUpload() {
  const t = useTranslations('documents.upload');
  const tError = useTranslations('errors');
  const { refreshUsage } = useUsageRefresh();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useUploadDocument((percentage) => {
    setUploadProgress(percentage);
  });

  const validateFile = (file: File): { isValid: boolean; errorMessage?: string } => {
    // Check file type
    if (!validateFileType(file)) {
      return {
        isValid: false,
        errorMessage: `Invalid file type: ${file.name}. Only PDF, DOCX, and XLSX files are supported.`,
      };
    }

    // Check file size
    if (!validateFileSize(file)) {
      const fileSizeMB = Math.round((file.size / (1024 * 1024)) * 10) / 10;
      return {
        isValid: false,
        errorMessage: `File too large: ${file.name} (${fileSizeMB} MB). Maximum file size is ${MAX_FILE_SIZE_MB} MB.`,
      };
    }

    return { isValid: true };
  };

  const processFiles = (files: FileList | null) => {
    if (!files) return;

    const fileArray = Array.from(files);
    const newValidationErrors: ValidationError[] = [];
    const validFiles: File[] = [];

    fileArray.forEach((file) => {
      const validation = validateFile(file);
      if (validation.isValid) {
        validFiles.push(file);
      } else if (validation.errorMessage) {
        newValidationErrors.push({
          filename: file.name,
          message: validation.errorMessage,
        });
      }
    });

    // Update state
    setSelectedFiles((prev) => [...prev, ...validFiles]);
    setValidationErrors(newValidationErrors);

    // TODO: Update toast API for new version
    // Show toast notifications for validation errors
    // if (newValidationErrors.length > 0) {
    //   newValidationErrors.forEach((error) => {
    //     toast({
    //       title: tError('fileValidation'),
    //       description: error.message,
    //       variant: "destructive",
    //     });
    //   });
    // }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    processFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = () => {
    setIsDragActive(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(e.target.files);
    // Reset input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadProgress(0);

    try {
      // Upload files sequentially
      for (const file of selectedFiles) {
        await uploadMutation.mutateAsync(file);
      }

      // Clear files and reset after successful upload
      setSelectedFiles([]);
      setUploadProgress(0);

      // Refresh usage data to reflect new document count
      refreshUsage();
    } catch (error: unknown) {
      const enhancedError = error as EnhancedApiError;
      const errorMessage = enhancedError.userMessage || enhancedError.message || 'Upload failed';

      // Set upload error state for UI updates
      setUploadError(errorMessage);

      // TODO: Update toast API for new version
      // Show toast notification for upload error
      // toast({
      //   title: tError('uploadFailed'),
      //   description: errorMessage,
      //   variant: "destructive",
      // });

      // Handle specific error types
      // if (enhancedError.errorCode === 'WORKER_UNAVAILABLE') {
      //   toast({
      //     title: tError('serviceUnavailable'),
      //     description: tError('serviceUnavailable'),
      //     variant: "destructive",
      //   });
      // } else if (enhancedError.errorCode === 'PROCESSING_FAILED') {
      //   toast({
      //     title: tError('processingFailed'),
      //     description: tError('processingFailed'),
      //     variant: "destructive",
      //   });
      // } else if (enhancedError.errorCode === 'FILE_NOT_FOUND') {
      //   toast({
      //     title: tError('fileNotFound'),
      //     description: tError('fileNotFound'),
      //     variant: "destructive",
      //   });
      // } else if (enhancedError.errorCode === 'RATE_LIMIT_EXCEEDED') {
      //   toast({
      //     title: tError('rateLimited'),
      //     description: tError('rateLimited'),
      //     variant: "destructive",
      //   });
      // }
    } finally {
      setIsUploading(false);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-6">
      {/* Upload Error */}
      {uploadError && (
        <Alert variant="destructive">
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      )}

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="space-y-2">
          {validationErrors.map((error, index) => (
            <Alert key={index} variant="destructive">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Upload Progress */}
      {isUploading && (
        <Card variant="glass" className="p-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-foreground">{t('uploading')}</span>
              <span className="text-muted-foreground">{Math.round(uploadProgress)}%</span>
            </div>
            <Progress value={uploadProgress} />
          </div>
        </Card>
      )}

      {/* Drag and Drop Zone */}
      <Card
        variant="glass"
        className={`p-8 border-2 border-dashed transition-colors cursor-pointer ${
          isDragActive
            ? 'border-primary bg-primary/10'
            : 'border-border-glassmorphism hover:border-primary bg-primary/5'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={openFileDialog}
        role="button"
        aria-label="Document upload drop zone"
      >
        <div className="flex flex-col items-center justify-center text-center">
          <Upload
            className={`h-12 w-12 mb-4 ${
              isDragActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          />
          <p className="text-lg font-medium text-foreground mb-1">
            {t('dragDrop')}
          </p>
          <p className="text-sm text-muted-foreground">
            {t('fileTypes')}
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.docx,.xlsx"
          multiple
          onChange={handleFileInputChange}
          data-testid="file-input"
        />
      </Card>

      {/* File Preview List */}
      {selectedFiles.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-foreground">
            Selected Files ({selectedFiles.length})
          </h3>
          <div className="space-y-2">
            {selectedFiles.map((file, index) => (
              <Card key={index} variant="glass" className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className="flex-shrink-0">{getFileIcon(file.name)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)} • {getFileExtension(file.name).substring(1).toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost-hover"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(index);
                    }}
                    className="flex-shrink-0 ml-2"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Upload Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleUpload}
          disabled={selectedFiles.length === 0 || isUploading}
          size="lg"
          variant="primary-glow"
          className="min-w-[200px]"
        >
          {isUploading ? t('uploading') : (selectedFiles.length > 0 ? `${t('button')} ${selectedFiles.length} file${selectedFiles.length > 1 ? 's' : ''}` : t('button'))}
        </Button>
      </div>
    </div>
  );
}
