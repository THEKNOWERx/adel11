/**
 * API Client Configuration for MED-RESCUE Responder Mobile
 */

import { MedRescueApiClient } from '../../../../packages/api-client/src/index.ts';
import { secureStorage } from '../auth/secureStorage.ts';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

export const responderApiClient = new MedRescueApiClient({
  baseUrl: API_BASE_URL,
  authToken: async () => {
    return secureStorage.getItem(secureStorage.KEYS.ACCESS_TOKEN);
  },
  timeoutMs: 12000,
});
