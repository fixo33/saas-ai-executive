'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, FileText, FileSpreadsheet, File as FileIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { useUploadDocument } from '@/lib/api/documents';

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
const getFileExtension = (filename: string): string => {
  return filename.substring(filename.lastIndexOf('.')).toLowerCase();
};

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

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

const getFileIcon = (filename: string) => {
  const extension = getFileExtension(filename);
  switch (extension) {
    case '.pdf':
      return <FileText className="h-5 w-5 text-red-500" />;
    case '.xlsx':
      return <FileSpreadsheet className="h-5 w-5 text-green-500" />;
    case '.docx':
      return <FileIcon className="h-5 w-5 text-blue-500" />;
    default:
      return <FileIcon className="h-5 w-5 text-gray-500" />;
  }
};

export function DocumentUpload() {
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

    // Clear errors after 5 seconds
    if (newValidationErrors.length > 0) {
      setTimeout(() => {
        setValidationErrors([]);
      }, 5000);
    }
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
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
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
        <Card className="p-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Uploading...</span>
              <span className="text-gray-500">{Math.round(uploadProgress)}%</span>
            </div>
            <Progress value={uploadProgress} />
          </div>
        </Card>
      )}

      {/* Drag and Drop Zone */}
      <Card
        className={`p-8 border-2 border-dashed transition-colors cursor-pointer ${
          isDragActive
            ? 'border-primary bg-primary/5'
            : 'border-gray-300 hover:border-gray-400'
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
              isDragActive ? 'text-primary' : 'text-gray-400'
            }`}
          />
          <p className="text-lg font-medium text-gray-700 mb-1">
            Drag and drop files here, or click to browse
          </p>
          <p className="text-sm text-gray-500">
            Supported formats: PDF, DOCX, XLSX (max {MAX_FILE_SIZE_MB}MB)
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
          <h3 className="text-lg font-semibold text-gray-900">
            Selected Files ({selectedFiles.length})
          </h3>
          <div className="space-y-2">
            {selectedFiles.map((file, index) => (
              <Card key={index} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className="flex-shrink-0">{getFileIcon(file.name)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(file.size)} • {getFileExtension(file.name).substring(1).toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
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
          className="min-w-[200px]"
        >
          {isUploading ? 'Uploading...' : `Upload ${selectedFiles.length > 0 ? `${selectedFiles.length} file${selectedFiles.length > 1 ? 's' : ''}` : ''}`}
        </Button>
      </div>
    </div>
  );
}
