'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth, UserRole } from '../../context/AuthContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient } from '../../services/adminApiClient';

export default function UsersPage() {
  const { t } = useLanguage();
  const { user, switchRole } = useAuth();

  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const {
    data: users,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => adminApiClient.getUsers(),
  });

  const filtered = (users || []).filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.organizationName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'system_admin':
        return t('مدير نظام مركزي', 'System Admin');
      case 'dispatcher':
        return t('مُرحّل طوارئ وغرفة عمليات', 'Dispatcher');
      case 'medical_supervisor':
        return t('مشرف طبي سريري', 'Medical Supervisor');
      case 'org_admin':
        return t('مدير مؤسسة شريكة', 'Org Admin');
      case 'facility_admin':
        return t('مدير منشأة صحية', 'Facility Admin');
      default:
        return role;
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('إدارة المستخدمين والصلاحيات (RBAC)', 'User Management & Role Permissions')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'إدارة حسابات المشغلين والمرحلين والأطباء المشرفين وتعيين الأدوار والصلاحيات',
              'Access control, operator accounts, role-based security assignments, and audit logging',
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="secondary" onClick={() => refetch()}>
            🔄 {t('تحديث السجل', 'Refresh')}
          </Button>
        </div>
      </div>

      {/* Role Switcher Sandbox for QA & Verification */}
      <Card
        title={t(
          'مبدّل الأدوار التفاعلي (بيئة التحقق والاختبار)',
          'Active Role Switcher (Simulation QA Sandbox)',
        )}
      >
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <span className="text-xs text-slate-600 font-semibold">
            {t('المحاكاة بصلاحية:', 'Simulate as Role:')}
          </span>
          {(
            [
              'system_admin',
              'dispatcher',
              'medical_supervisor',
              'org_admin',
              'facility_admin',
            ] as UserRole[]
          ).map((r) => (
            <button
              key={r}
              onClick={() => switchRole(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                user?.role === r
                  ? 'bg-[#006699] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {getRoleLabel(r)}
            </button>
          ))}
        </div>
      </Card>

      {/* Search and Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('البحث بالاسم أو البريد', 'Search User')}
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'ابحث بالاسم، الهاتف، أو البريد...',
                'Search by name, phone, email...',
              )}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#006699]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('تصفية حسب الدور', 'Filter by Role')}
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="all">{t('كافة الأدوار والصلاحيات', 'All Roles')}</option>
              <option value="system_admin">{t('مدير نظام مركزي', 'System Admin')}</option>
              <option value="dispatcher">{t('مُرحّل طوارئ', 'Dispatcher')}</option>
              <option value="medical_supervisor">
                {t('مشرف طبي سريري', 'Medical Supervisor')}
              </option>
              <option value="org_admin">{t('مدير مؤسسة شريكة', 'Org Admin')}</option>
              <option value="facility_admin">{t('مدير منشأة صحية', 'Facility Admin')}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Users Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('المستخدم', 'User')}</th>
                <th className="px-4 py-3">{t('الدور الوظيفي', 'Role / RBAC')}</th>
                <th className="px-4 py-3">{t('الجهة التابع لها', 'Organization')}</th>
                <th className="px-4 py-3">{t('الحالة', 'Status')}</th>
                <th className="px-4 py-3">{t('آخر تسجيل دخول', 'Last Login')}</th>
                <th className="px-4 py-3 text-center">{t('الإجراء', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {t('جاري تحميل المستخدمين...', 'Loading users...')}
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{u.fullName}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {u.email} • {u.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-800">
                        {getRoleLabel(u.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{u.organizationName}</td>
                    <td className="px-4 py-3">
                      {u.isActive ? (
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          ✓ {t('نشط', 'Active')}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded">
                          ✕ {t('موقوف', 'Suspended')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 font-mono">
                      {new Date(u.lastLogin).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => alert(`تعديل صلاحيات المستخدم: ${u.fullName}`)}
                        className="px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-700 rounded hover:bg-slate-200 transition"
                      >
                        {t('تعديل الصلاحيات', 'Edit Roles')}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {t('لا يوجد مستخدمون يطابقون خيارات التصفية', 'No users found')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </DashboardLayout>
  );
}
