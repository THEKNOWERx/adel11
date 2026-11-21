'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient, DashboardAuditLog } from '../../services/adminApiClient';

export default function AuditLogsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [actionFilter, setActionFilter] = useState<string>('all');

  const {
    data: auditLogs,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['audit-logs-list'],
    queryFn: () => adminApiClient.getAuditLogs(),
  });

  const filtered = (auditLogs || []).filter((log) => {
    if (actionFilter !== 'all' && !log.action.toLowerCase().includes(actionFilter.toLowerCase())) {
      return false;
    }
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        log.id.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        log.resourceId.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('سجل التدقيق والعمليات الرقابية (Audit Trail)', 'Security & Operations Audit Trail')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'سجل غير قابل للتعديل يوثق كافة القرارات الإدارية، توجيهات الفرق، وحذف بيانات التتبع',
              'Immutable ledger recording administrative decisions, dispatches, role changes, and data purges'
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="secondary" onClick={() => refetch()}>
            🔄 {t('تحديث السجل', 'Refresh')}
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('البحث في السجل', 'Search Audit Logs')}
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('ابحث برقم البلاغ، اسم الموظف، أو الإجراء...', 'Search by actor, action, resource...')}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#006699]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('نوع الإجراء', 'Action Type')}
            </label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="all">{t('كافة الإجراءات المسجلة', 'All Actions')}</option>
              <option value="ASSIGN">{t('تعيين بلاغ إسعافي (ASSIGN)', 'Incident Assignment')}</option>
              <option value="PURGE">{t('تطهير بيانات التتبع (PURGE)', 'Location Retention Purge')}</option>
              <option value="STATUS">{t('تغيير حالة (STATUS)', 'Status Transition')}</option>
              <option value="APPROVE">{t('اعتماد طبي (APPROVE)', 'Clinical Approval')}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Audit Log Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('الوقت والتاريخ', 'Timestamp')}</th>
                <th className="px-4 py-3">{t('الإجراء العملياتي', 'Action')}</th>
                <th className="px-4 py-3">{t('المسؤول / المشغل', 'Actor')}</th>
                <th className="px-4 py-3">{t('المورد / المعرف', 'Resource ID')}</th>
                <th className="px-4 py-3">{t('عنوان IP', 'IP Address')}</th>
                <th className="px-4 py-3">{t('التفاصيل والبيان', 'Details')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {t('جاري جلب سجل التدقيق...', 'Loading audit logs...')}
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{log.actorName}</div>
                      <div className="font-mono text-xs text-slate-400">{log.actorId}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#006699] font-medium">
                      {log.resourceId}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {log.ipAddress}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {log.details}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {t('لا توجد سجلات تطابق البحث', 'No audit logs found')}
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
