'use client';

import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth, UserRole } from '../../context/AuthContext';
import { Button } from '../ui/Button';

export function Header() {
  const { locale, toggleLocale, t } = useLanguage();
  const { user, logout, switchRole } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-10">
      {/* Left: Quick System Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-slate-700">
            {t('النظام المركزي متصل (عمان)', 'Central System Online (Amman)')}
          </span>
        </div>
        <span className="text-slate-300">|</span>
        <div className="text-xs text-slate-500 hidden md:block">
          {t('حماية البيانات الشخصية: ممتثل (قانون PDPL الأردني)', 'Jordan PDPL Compliant')}
        </div>
      </div>

      {/* Right: Controls & Profile */}
      <div className="flex items-center gap-3">
        {/* Quick Role Switcher (For enterprise testing across all 5 roles) */}
        <div className="hidden lg:flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs">
          <span className="text-slate-500 px-1 font-medium">{t('تجربة دور:', 'Role:')}</span>
          {(['system_admin', 'dispatcher', 'medical_supervisor', 'org_admin'] as UserRole[]).map(
            (r) => (
              <button
                key={r}
                onClick={() => switchRole(r)}
                className={`px-2 py-1 rounded font-medium transition-all ${
                  user?.role === r
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r === 'system_admin'
                  ? 'Admin'
                  : r === 'dispatcher'
                    ? 'Dispatch'
                    : r === 'medical_supervisor'
                      ? 'Supervisor'
                      : 'Org'}
              </button>
            ),
          )}
        </div>

        {/* Language Toggle */}
        <button
          onClick={toggleLocale}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
          title="Switch Language / تغيير اللغة"
        >
          {locale === 'ar' ? 'English' : 'عربي'}
        </button>

        {/* 911 Call Link */}
        <a
          href="tel:911"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition-colors"
        >
          <span>🚨</span>
          <span>911</span>
        </a>

        {/* User Info & Logout */}
        <div className="flex items-center gap-2 ltr:pl-2 rtl:pr-2 border-s border-slate-200">
          <div className="text-end hidden sm:block">
            <div className="text-xs font-bold text-slate-800">
              {user?.fullName || 'مسؤول النظام'}
            </div>
            <div className="text-[10px] text-slate-500">{user?.organizationName}</div>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} title={t('تسجيل الخروج', 'Logout')}>
            {t('خروج', 'Logout')}
          </Button>
        </div>
      </div>
    </header>
  );
}
