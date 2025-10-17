import { apiClient } from './api-client';

export interface CheckoutSession {
  checkout_url: string;
}

export async function createCheckoutSession(): Promise<CheckoutSession> {
  return apiClient<CheckoutSession>('/stripe/create-checkout-session', {
    method: 'POST',
  });
}