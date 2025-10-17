import { apiClient } from './api-client';

export interface CheckoutSession {
  checkout_url: string;
}

export interface PortalSession {
  portal_url: string;
}

export interface CreatePortalSessionRequest {
  return_url: string;
}

export async function createCheckoutSession(): Promise<CheckoutSession> {
  return apiClient<CheckoutSession>('/stripe/create-checkout-session', {
    method: 'POST',
  });
}

export async function createPortalSession(returnUrl: string): Promise<PortalSession> {
  return apiClient<PortalSession>('/stripe/create-portal-session', {
    method: 'POST',
    body: JSON.stringify({ return_url: returnUrl }),
  });
}