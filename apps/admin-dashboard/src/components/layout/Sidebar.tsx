'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth, UserRole } from '../../context/AuthContext';

interface NavItem {
  href: string;
  labelAr: string;
  labelEn: string;
  icon: string;
  requiredRoles?: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/overview',
    labelAr: 'نظرة عامة والعمليات',
    labelEn: 'Overview & Operations',
    icon: '📊',
  },
  {
    href: '/incidents',
    labelAr: 'إدارة البلاغات الإسعافية',
    labelEn: 'Incident Management',
    icon: '🚨',
  },
  { href: '/map', labelAr: 'الخريطة الميدانية المباشرة', labelEn: 'Operational Map', icon: '🗺️' },
  {
    href: '/responders',
    labelAr: 'المستجيبون الميدانيون',
    labelEn: 'Responder Management',
    icon: '🚑',
  },
  {
    href: '/organizations',
    labelAr: 'الجهات والمنظمات',
    labelEn: 'Organizations',
    icon: '🏢',
    requiredRoles: ['system_admin', 'org_admin'],
  },
  {
    href: '/facilities',
    labelAr: 'المنشآت والمستشفيات',
    labelEn: 'Healthcare Facilities',
    icon: '🏥',
  },
  {
    href: '/medical-content',
    labelAr: 'مراجعة المحتوى السريري',
    labelEn: 'Clinical Content Review',
    icon: '🩺',
    requiredRoles: ['system_admin', 'medical_supervisor'],
  },
  {
    href: '/users',
    labelAr: 'المستخدمون والصلاحيات',
    labelEn: 'User Management',
    icon: '👥',
    requiredRoles: ['system_admin'],
  },
  { href: '/reports', labelAr: 'التقارير الإحصائية', labelEn: 'Analytics & Reports', icon: '📈' },
  {
    href: '/audit-logs',
    labelAr: 'سجلات التدقيق الأمني',
    labelEn: 'Audit Logs',
    icon: '⚖️',
    requiredRoles: ['system_admin', 'medical_supervisor'],
  },
  {
    href: '/security-events',
    labelAr: 'أحداث الأمان والحماية',
    labelEn: 'Security Events',
    icon: '🛡️',
    requiredRoles: ['system_admin'],
  },
  { href: '/settings', labelAr: 'إعدادات المنظومة', labelEn: 'System Settings', icon: '⚙️' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { user, hasRole } = useAuth();

  return (
    <aside className="w-72 bg-[#0A2540] text-slate-200 flex flex-col flex-shrink-0 border-e border-slate-800 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#006699] flex items-center justify-center text-white font-black text-lg shadow-sm">
          MR
        </div>
        <div>
          <h1 className="text-sm font-bold text-white tracking-wide">MED-RESCUE</h1>
          <p className="text-[11px] text-sky-400 font-medium">
            {t('المملكة الأردنية الهاشمية', 'Hashemite Kingdom of Jordan')}
          </p>
        </div>
      </div>

      {/* Role / Org Status Banner */}
      <div className="mx-4 my-3 p-3 rounded-lg bg-slate-900/70 border border-slate-800 text-xs">
        <div className="flex items-center justify-between text-slate-400 mb-1">
          <span>{t('الدور العملياتي:', 'Active Role:')}</span>
          <span className="font-semibold text-emerald-400 uppercase">{user?.role || 'Guest'}</span>
        </div>
        <div className="text-[11px] text-slate-400 truncate">
          {user?.organizationName || 'Ministry of Health'}
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          // Check role permissions
          if (item.requiredRoles && !hasRole(...item.requiredRoles)) {
            return null;
          }

          const isActive =
            pathname === item.href || (item.href !== '/overview' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-[#006699] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-850 hover:text-white'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span className="flex-1">{t(item.labelAr, item.labelEn)}</span>
            </Link>
          );
        })}
      </nav>

      {/* Simulation Safety Badge */}
      <div className="p-4 border-t border-slate-800">
        <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-[11px] text-amber-300 leading-tight">
          <p className="font-bold mb-0.5">⚠️ {t('بيئة محاكاة وتدريب', 'Simulation Mode')}</p>
          <p className="text-slate-400">
            {t('لن يتم توجيه أي بلاغات لسيارات إسعاف حقيقية.', 'Live dispatch strictly disabled.')}
          </p>
        </div>
      </div>
    </aside>
  );
}
