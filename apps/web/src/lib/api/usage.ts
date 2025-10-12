import { apiClient } from './api-client';
import type { UsageDashboard } from '@/types/usage';

export async function getUsageDashboard(): Promise<UsageDashboard> {
  return apiClient<UsageDashboard>('/usage/dashboard');
}