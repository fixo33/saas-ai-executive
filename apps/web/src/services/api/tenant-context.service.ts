import { apiClient } from '@/lib/api/api-client';
import { CompanyContext } from '@/types/company-context';

/**
 * Tenant Context Service
 * Handles all API communication for company context management
 */

/**
 * Fetch the current tenant's company context
 * GET /api/tenant/context
 */
export async function getContext(): Promise<CompanyContext> {
  try {
    const response = await apiClient<CompanyContext>('/api/tenant/context', {
      method: 'GET',
    });
    return response;
  } catch (error: any) {
    console.error('Failed to fetch context:', error);
    throw new Error(error.userMessage || 'Failed to fetch company context');
  }
}

/**
 * Update the entire tenant's company context
 * POST /api/tenant/context
 */
export async function updateContext(context: CompanyContext): Promise<CompanyContext> {
  try {
    const response = await apiClient<CompanyContext>('/api/tenant/context', {
      method: 'POST',
      body: JSON.stringify(context),
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response;
  } catch (error: any) {
    console.error('Failed to update context:', error);
    throw new Error(error.userMessage || 'Failed to save company context');
  }
}

/**
 * Update a specific field in the tenant's company context
 * PATCH /api/tenant/context/:field
 */
export async function updateContextField(field: string, value: any): Promise<CompanyContext> {
  try {
    const response = await apiClient<CompanyContext>(
      `/api/tenant/context/${encodeURIComponent(field)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ value }),
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return response;
  } catch (error: any) {
    console.error(`Failed to update context field ${field}:`, error);
    throw new Error(error.userMessage || `Failed to update ${field}`);
  }
}

/**
 * Reset the tenant's company context to default values
 * DELETE /api/tenant/context
 */
export async function resetContext(): Promise<void> {
  try {
    await apiClient<void>('/api/tenant/context', {
      method: 'DELETE',
    });
  } catch (error: any) {
    console.error('Failed to reset context:', error);
    throw new Error(error.userMessage || 'Failed to reset company context');
  }
}

/**
 * Get context change history for a tenant
 * GET /api/tenant/context/history
 */
export interface ContextHistoryResponse {
  data: Array<{
    version: number;
    timestamp: string;
    changes: Array<{
      field: string;
      oldValue: unknown;
      newValue: unknown;
    }>;
    changedBy?: string;
  }>;
  total: number;
}

export async function getContextHistory(limit = 5, offset = 0): Promise<ContextHistoryResponse> {
  try {
    const response = await apiClient<ContextHistoryResponse>(
      `/api/tenant/context/history?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
      }
    );
    return response;
  } catch (error: any) {
    console.error('Failed to fetch context history:', error);
    throw new Error(error.userMessage || 'Failed to fetch context history');
  }
}

/**
 * Revert company context to a previous version
 * POST /api/tenant/context/revert/:version
 */
export async function revertContextToVersion(version: number): Promise<CompanyContext> {
  try {
    const response = await apiClient<CompanyContext>(
      `/api/tenant/context/revert/${version}`,
      {
        method: 'POST',
      }
    );
    return response;
  } catch (error: any) {
    console.error(`Failed to revert context to version ${version}:`, error);
    throw new Error(error.userMessage || `Failed to revert context to version ${version}`);
  }
}
