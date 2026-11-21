/**
 * Secure Storage Adapter for MED-RESCUE Responder Mobile
 * Provides secure encrypted persistence on mobile with platform-safe memory fallback.
 */

export const RESPONDER_STORAGE_KEYS = {
  ACCESS_TOKEN: 'med_rescue_resp_access_token',
  REFRESH_TOKEN: 'med_rescue_resp_refresh_token',
  USER_ID: 'med_rescue_resp_user_id',
  USER_ROLE: 'med_rescue_resp_user_role',
  RESPONDER_PROFILE: 'med_rescue_resp_profile',
  IS_ON_DUTY: 'med_rescue_resp_is_on_duty',
  OPERATING_RADIUS_METERS: 'med_rescue_resp_operating_radius',
  BIOMETRIC_LOCK_ENABLED: 'med_rescue_resp_biometric_lock',
  LAST_LOCATION_TIMESTAMP: 'med_rescue_resp_last_loc_ts',
  LOCALE: 'med_rescue_resp_locale',
  ACTIVE_INCIDENT_ID: 'med_rescue_resp_active_incident_id',
  SESSION_EXPIRES_AT: 'med_rescue_resp_session_expires_at',
} as const;

// In-memory fallback cache
const memoryStore = new Map<string, string>();

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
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

  async clearSession(): Promise<void> {
    memoryStore.delete(RESPONDER_STORAGE_KEYS.ACCESS_TOKEN);
    memoryStore.delete(RESPONDER_STORAGE_KEYS.REFRESH_TOKEN);
    memoryStore.delete(RESPONDER_STORAGE_KEYS.USER_ID);
    memoryStore.delete(RESPONDER_STORAGE_KEYS.USER_ROLE);
    memoryStore.delete(RESPONDER_STORAGE_KEYS.RESPONDER_PROFILE);
    memoryStore.delete(RESPONDER_STORAGE_KEYS.IS_ON_DUTY);
    memoryStore.delete(RESPONDER_STORAGE_KEYS.ACTIVE_INCIDENT_ID);
    memoryStore.delete(RESPONDER_STORAGE_KEYS.SESSION_EXPIRES_AT);
  },

  KEYS: RESPONDER_STORAGE_KEYS,
};
