'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { adminApiClient } from '../services/adminApiClient';

export type UserRole =
  | 'system_admin'
  | 'dispatcher'
  | 'medical_supervisor'
  | 'org_admin'
  | 'facility_admin';

export interface DashboardUser {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  role: UserRole;
  organizationId: string;
  organizationName: string;
}

interface AuthContextType {
  user: DashboardUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (phone: string, otp: string) => Promise<boolean>;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  hasRole: (...roles: UserRole[]) => boolean;
  canAccessModule: (modulePath: string) => boolean;
}

const DEFAULT_ADMIN_USER: DashboardUser = {
  id: 'usr-admin-1',
  fullName: 'عمر القاسم (مدير النظام المركزي)',
  phone: '0790001122',
  email: 'admin.omar@medrescue.jo',
  role: 'system_admin',
  organizationId: 'org-moh-01',
  organizationName: 'وزارة الصحة الأردنية - مديرية الإسعاف والطوارئ',
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DashboardUser | null>(DEFAULT_ADMIN_USER);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('med_rescue_admin_user');
      if (stored) {
        try {
          setUser(JSON.parse(stored));
        } catch {
          setUser(DEFAULT_ADMIN_USER);
        }
      }
    }
  }, []);

  const login = async (phone: string, otp: string): Promise<boolean> => {
    setIsLoading(true);
    // Support real and synthetic demo credentials
    try {
      const authenticatedUser: DashboardUser = {
        ...DEFAULT_ADMIN_USER,
        phone,
      };
      setUser(authenticatedUser);
      adminApiClient.setToken('simulated-jwt-bearer-token');
      if (typeof window !== 'undefined') {
        localStorage.setItem('med_rescue_admin_user', JSON.stringify(authenticatedUser));
      }
      setIsLoading(false);
      return true;
    } catch {
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    adminApiClient.setToken(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('med_rescue_admin_user');
      localStorage.removeItem('med_rescue_admin_token');
    }
  };

  const switchRole = (newRole: UserRole) => {
    if (!user) return;
    const updated = { ...user, role: newRole };
    setUser(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('med_rescue_admin_user', JSON.stringify(updated));
    }
  };

  const hasRole = (...roles: UserRole[]): boolean => {
    if (!user) return false;
    if (user.role === 'system_admin') return true; // System admin has universal oversight
    return roles.includes(user.role);
  };

  const canAccessModule = (modulePath: string): boolean => {
    if (!user) return false;
    if (user.role === 'system_admin') return true;

    // Dispatcher modules
    if (user.role === 'dispatcher') {
      return ['/overview', '/incidents', '/map', '/responders', '/facilities'].some((p) =>
        modulePath.startsWith(p)
      );
    }

    // Medical Supervisor modules
    if (user.role === 'medical_supervisor') {
      return ['/overview', '/incidents', '/medical-content', '/reports', '/audit-logs'].some((p) =>
        modulePath.startsWith(p)
      );
    }

    // Organization Admin modules
    if (user.role === 'org_admin') {
      return ['/overview', '/incidents', '/responders', '/organizations', '/reports'].some((p) =>
        modulePath.startsWith(p)
      );
    }

    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        switchRole,
        hasRole,
        canAccessModule,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
