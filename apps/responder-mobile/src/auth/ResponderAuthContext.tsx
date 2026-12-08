/**
 * Responder Authentication Context
 * Manages verified responder sessions, duty readiness, and field access control.
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { ResponderProfile, AuthTokens } from '../../../../packages/shared-types/src/index.ts';
import { secureStorage } from './secureStorage';
import { ResponderAuthService } from '../services/responderAuthService';
import { DutyLocationService } from '../services/dutyLocationService';

export interface ResponderAuthContextType {
  profile: ResponderProfile | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isVerified: boolean;
  isOnDuty: boolean;
  isLoading: boolean;
  isBiometricLockEnabled: boolean;
  requestOtp: (phone: string) => Promise<{ success: boolean; message: string }>;
  verifyOtp: (
    phone: string,
    otp: string,
    license: string,
  ) => Promise<{ success: boolean; error?: string }>;
  toggleDuty: (targetDuty?: boolean) => Promise<boolean>;
  toggleBiometrics: (enabled: boolean) => Promise<void>;
  logout: () => Promise<void>;
}

const ResponderAuthContext = createContext<ResponderAuthContextType | null>(null);

export function ResponderAuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<ResponderProfile | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isOnDuty, setIsOnDuty] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBiometricLockEnabled, setIsBiometricLockEnabled] = useState<boolean>(false);

  // Restore responder session on app startup
  useEffect(() => {
    async function restoreSession() {
      try {
        const storedToken = await secureStorage.getItem(secureStorage.KEYS.ACCESS_TOKEN);
        const storedProfileStr = await secureStorage.getItem(secureStorage.KEYS.RESPONDER_PROFILE);
        const storedDuty = await secureStorage.getItem(secureStorage.KEYS.IS_ON_DUTY);
        const storedBiometric = await secureStorage.getItem(
          secureStorage.KEYS.BIOMETRIC_LOCK_ENABLED,
        );

        if (storedToken && storedProfileStr) {
          const loadedProfile = JSON.parse(storedProfileStr) as ResponderProfile;

          // Verify that account is still eligible and not suspended
          const check = ResponderAuthService.isResponderEligibleForDuty(loadedProfile);
          if (check.eligible) {
            setProfile(loadedProfile);
            setTokens({
              accessToken: storedToken,
              refreshToken: (await secureStorage.getItem(secureStorage.KEYS.REFRESH_TOKEN)) || '',
              tokenType: 'Bearer',
              expiresInSeconds: 900,
              userId: loadedProfile.userId,
              role: 'verified_responder',
              sessionId: 'restored-resp-session',
            });

            const onDutyBool = storedDuty === 'true';
            setIsOnDuty(onDutyBool);
            await DutyLocationService.setDutyStatus(onDutyBool);
          } else {
            await secureStorage.clearSession();
          }
        }

        if (storedBiometric === 'true') {
          setIsBiometricLockEnabled(true);
        }
      } catch {
        // Fallback to unauthenticated login screen
      } finally {
        setIsLoading(false);
      }
    }

    restoreSession();
  }, []);

  const requestOtp = async (phone: string) => {
    return ResponderAuthService.requestOtp(phone);
  };

  const verifyOtp = async (phone: string, otp: string, license: string) => {
    const res = await ResponderAuthService.verifyOtp(phone, otp, license);
    if (res.success && res.session) {
      setProfile(res.session.profile);
      setTokens(res.session.tokens);
      setIsOnDuty(false);
      return { success: true };
    }
    return { success: false, error: res.error || 'فشلت عملية المصادقة' };
  };

  const toggleDuty = async (targetDuty?: boolean): Promise<boolean> => {
    const nextDuty = targetDuty !== undefined ? targetDuty : !isOnDuty;
    setIsOnDuty(nextDuty);
    await DutyLocationService.setDutyStatus(nextDuty);
    if (profile) {
      const updatedProfile = { ...profile, isOnDuty: nextDuty };
      setProfile(updatedProfile);
      await secureStorage.setItem(
        secureStorage.KEYS.RESPONDER_PROFILE,
        JSON.stringify(updatedProfile),
      );
    }
    return nextDuty;
  };

  const toggleBiometrics = async (enabled: boolean): Promise<void> => {
    setIsBiometricLockEnabled(enabled);
    await secureStorage.setItem(
      secureStorage.KEYS.BIOMETRIC_LOCK_ENABLED,
      enabled ? 'true' : 'false',
    );
  };

  const logout = async () => {
    await DutyLocationService.setDutyStatus(false);
    DutyLocationService.stopTracking();
    await ResponderAuthService.logout();
    setProfile(null);
    setTokens(null);
    setIsOnDuty(false);
  };

  return (
    <ResponderAuthContext.Provider
      value={{
        profile,
        tokens,
        isAuthenticated: Boolean(tokens && profile),
        isVerified: profile?.verificationStatus === 'VERIFIED',
        isOnDuty,
        isLoading,
        isBiometricLockEnabled,
        requestOtp,
        verifyOtp,
        toggleDuty,
        toggleBiometrics,
        logout,
      }}
    >
      {children}
    </ResponderAuthContext.Provider>
  );
}

export function useResponderAuth() {
  const context = useContext(ResponderAuthContext);
  if (!context) {
    throw new Error('useResponderAuth must be used within a ResponderAuthProvider');
  }
  return context;
}
