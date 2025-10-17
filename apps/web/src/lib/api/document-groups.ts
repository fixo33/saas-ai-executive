import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './api-client';
import { z } from 'zod';

// TypeScript interfaces
export interface DocumentGroup {
  id: string;
  tenant_id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  document_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateGroupDto {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface UpdateGroupDto {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface AssignGroupsDto {
  group_ids: string[];
}

export interface AssignGroupsResponse {
  document_id: string;
  groups_assigned: number;
  groups: Array<{
    id: string;
    name: string;
  }>;
}

export interface DocumentGroupsResponse {
  groups: DocumentGroup[];
}

export interface DocumentGroupResponse {
  group: DocumentGroup;
}

// Zod validation schemas
export const createGroupSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido').max(100, 'Máximo 100 caracteres'),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color debe ser formato hex (#RRGGBB)').optional(),
  icon: z.string().max(50, 'Máximo 50 caracteres').optional(),
});

export const updateGroupSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().max(50).optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'Al menos un campo debe ser actualizado',
});

export const assignGroupsSchema = z.object({
  group_ids: z.array(z.string().uuid()).min(1, 'Selecciona al menos un grupo'),
});

/**
 * Hook to fetch all document groups with caching
 */
export function useDocumentGroups() {
  return useQuery<DocumentGroupsResponse>({
    queryKey: ['document-groups'],
    queryFn: () => apiClient<DocumentGroupsResponse>('/v1/document-groups'),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Hook to create a new document group
 */
export function useCreateGroup() {
  const queryClient = useQueryClient();

  return useMutation<DocumentGroupResponse, Error, CreateGroupDto>({
    mutationFn: (data) =>
      apiClient<DocumentGroupResponse>('/v1/document-groups', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      // Invalidate document groups query to trigger refresh
      queryClient.invalidateQueries({ queryKey: ['document-groups'] });
    },
  });
}

/**
 * Hook to update an existing document group
 */
export function useUpdateGroup() {
  const queryClient = useQueryClient();

  return useMutation<
    DocumentGroupResponse,
    Error,
    { groupId: string; data: UpdateGroupDto }
  >({
    mutationFn: ({ groupId, data }) =>
      apiClient<DocumentGroupResponse>(`/v1/document-groups/${groupId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      // Invalidate document groups query to trigger refresh
      queryClient.invalidateQueries({ queryKey: ['document-groups'] });
    },
  });
}

/**
 * Hook to delete a document group with optimistic UI updates
 */
export function useDeleteGroup() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (groupId) =>
      apiClient(`/v1/document-groups/${groupId}`, {
        method: 'DELETE',
      }),
    onMutate: async (groupId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['document-groups'] });

      // Snapshot the previous value
      const previousGroups = queryClient.getQueryData<DocumentGroupsResponse>(['document-groups']);

      // Optimistically remove the group from the list
      if (previousGroups) {
        queryClient.setQueryData<DocumentGroupsResponse>(['document-groups'], {
          groups: previousGroups.groups.filter(g => g.id !== groupId),
        });
      }

      // Return a context object with the snapshotted value
      return { previousGroups };
    },
    onError: (error, groupId, context: any) => {
      // If the mutation fails, roll back
      if (context?.previousGroups) {
        queryClient.setQueryData(['document-groups'], context.previousGroups);
      }
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: ['document-groups'] });
    },
  });
}

/**
 * Hook to assign documents to groups
 */
export function useAssignDocumentsToGroups() {
  const queryClient = useQueryClient();

  return useMutation<
    AssignGroupsResponse,
    Error,
    { documentId: string; groupIds: string[] }
  >({
    mutationFn: ({ documentId, groupIds }) =>
      apiClient<AssignGroupsResponse>(`/v1/document-groups/documents/${documentId}/groups`, {
        method: 'POST',
        body: JSON.stringify({ group_ids: groupIds }),
      }),
    onSuccess: () => {
      // Invalidate both documents and document groups queries
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['document-groups'] });
    },
  });
}

/**
 * Hook to remove a document from a group
 */
export function useRemoveDocumentFromGroup() {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    { documentId: string; groupId: string }
  >({
    mutationFn: ({ documentId, groupId }) =>
      apiClient(`/v1/document-groups/documents/${documentId}/groups/${groupId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      // Invalidate both documents and document groups queries
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['document-groups'] });
    },
  });
}