import { MedRescueApiClient } from '@med-rescue/api-client';
import { secureStorage } from '../auth/secureStorage';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.31:8000';

export const apiClient = new MedRescueApiClient({
  baseUrl: BASE_URL,
  authToken: async () => {
    return secureStorage.getItem(secureStorage.KEYS.ACCESS_TOKEN);
  },
  timeoutMs: 8000,
});
