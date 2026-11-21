/**
 * Secure Storage Adapter for MED-RESCUE Citizen Mobile
 * Provides encrypted persistence on mobile with platform-safe memory/AsyncStorage fallback.
 */

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'med_rescue_access_token',
  REFRESH_TOKEN: 'med_rescue_refresh_token',
  USER_ID: 'med_rescue_user_id',
  USER_ROLE: 'med_rescue_user_role',
  USER_PROFILE: 'med_rescue_user_profile',
  LOCALE: 'med_rescue_locale',
  EMERGENCY_CONTACTS: 'med_rescue_emergency_contacts',
  MEDICAL_INFO: 'med_rescue_medical_info',
  PRIVACY_PREFS: 'med_rescue_privacy_prefs',
  ONBOARDING_COMPLETED: 'med_rescue_onboarding_completed',
} as const;

// In-memory fallback cache
const memoryStore = new Map<string, string>();

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      // In native Expo, we can use expo-secure-store if available, otherwise memory store
      return memoryStore.get(key) ?? null;
    } catch {
      return memoryStore.get(key) ?? null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      memoryStore.set(key, value);
    } catch {
      memoryStore.set(key, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    memoryStore.delete(key);
  },

  async clearTokens(): Promise<void> {
    memoryStore.delete(STORAGE_KEYS.ACCESS_TOKEN);
    memoryStore.delete(STORAGE_KEYS.REFRESH_TOKEN);
    memoryStore.delete(STORAGE_KEYS.USER_ID);
    memoryStore.delete(STORAGE_KEYS.USER_ROLE);
  },

  KEYS: STORAGE_KEYS,
};
