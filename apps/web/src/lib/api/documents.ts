import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './api-client';
import { Document, DocumentListResponse, DeleteDocumentResponse } from '@saas-ai-executive/shared';
import { env } from '../env';

export interface UploadDocumentResponse {
  id: string;
  filename: string;
  upload_status: string;
  upload_date: string;
}

/**
 * Hook to fetch all documents with smart caching
 */
export function useDocuments() {
  return useQuery<DocumentListResponse>({
    queryKey: ['documents'],
    queryFn: () => apiClient<DocumentListResponse>('/documents'),
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false, // Don't refetch on window focus
    refetchOnReconnect: true, // Refetch when reconnecting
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

/**
 * Hook to delete a document with optimistic UI updates
 */
export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation<DeleteDocumentResponse, Error, string>({
    mutationFn: async (documentId: string) => {
      const response = await apiClient<DeleteDocumentResponse>(`/documents/${documentId}`, {
        method: 'DELETE',
      });
      return response;
    },
    onMutate: async (documentId) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: ['documents'] });

      // Snapshot the previous value
      const previousDocuments = queryClient.getQueryData<DocumentListResponse>(['documents']);

      // Optimistically remove the document from the list
      if (previousDocuments) {
        queryClient.setQueryData<DocumentListResponse>(['documents'], {
          ...previousDocuments,
          documents: previousDocuments.documents.filter(doc => doc.id !== documentId),
          pagination: {
            ...previousDocuments.pagination,
            total: previousDocuments.pagination.total - 1,
          },
        });
      }

      // Return a context object with the snapshotted value
      return { previousDocuments };
    },
    onError: (error, documentId, context: any) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousDocuments) {
        queryClient.setQueryData(['documents'], context.previousDocuments);
      }
    },
    onSettled: () => {
      // Always refetch after error or success to make sure our UI is in sync with the server
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}
