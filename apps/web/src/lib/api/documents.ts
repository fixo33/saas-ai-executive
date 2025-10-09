import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './api-client';
import { Document, DocumentListResponse } from '@saas-ai-executive/shared';
import { env } from '../env';

export interface UploadDocumentResponse {
  id: string;
  filename: string;
  upload_status: string;
  upload_date: string;
}

/**
 * Hook to fetch all documents with automatic polling every 3 seconds
 */
export function useDocuments() {
  return useQuery<DocumentListResponse>({
    queryKey: ['documents'],
    queryFn: () => apiClient<DocumentListResponse>('/documents'),
    refetchInterval: 3000, // Poll every 3 seconds
  });
}

/**
 * Hook to upload a document with progress tracking
 */
export function useUploadDocument(
  onProgress?: (percentage: number) => void
) {
  const queryClient = useQueryClient();

  return useMutation<UploadDocumentResponse, Error, File>({
    mutationFn: async (file: File) => {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append('file', file);

        // Track upload progress
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentage = (event.loaded / event.total) * 100;
            onProgress?.(percentage);
          }
        };

        // Handle successful upload
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (error) {
              reject(new Error('Failed to parse response'));
            }
          } else {
            try {
              const error = JSON.parse(xhr.responseText);
              reject(new Error(error.message || 'Upload failed'));
            } catch {
              reject(new Error('Upload failed'));
            }
          }
        };

        // Handle network errors
        xhr.onerror = () => reject(new Error('Network error during upload'));

        // Send request
        const token = localStorage.getItem('auth_token');
        xhr.open('POST', `${env.apiUrl}/documents/upload`);
        if (token) {
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }
        xhr.send(formData);
      });
    },
    onSuccess: () => {
      // Invalidate documents query to trigger refresh
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}
