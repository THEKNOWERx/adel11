'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient } from '../../services/adminApiClient';

export default function SecurityEventsPage() {
  const { t } = useLanguage();

  const [severityFilter, setSeverityFilter] = useState<string>('all');

  const {
    data: events,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['security-events-list'],
    queryFn: () => adminApiClient.getSecurityEvents(),
  });

  const filtered = (events || []).filter((e) => {
    if (severityFilter !== 'all' && e.severity !== severityFilter) return false;
    return true;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800">
            CRITICAL 🚨
          </span>
        );
      case 'HIGH':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-orange-100 text-orange-800">
            HIGH ⚠️
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">
            MEDIUM ⚡
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800">
            LOW ℹ️
          </span>
        );
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('أحداث الأمان السيبراني وكشف التهديدات', 'Cybersecurity Events & Threat Detection')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'رصد محاولات الاختراق، منع انتهاك حدود المؤسسات (Cross-Tenant)، وحجب تزييف المواقع GPS',
              'Threat intelligence, cross-tenant isolation enforcement, and GPS spoofing defense telemetry',
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="secondary" onClick={() => refetch()}>
            🔄 {t('تحديث التهديدات', 'Refresh')}
          </Button>
        </div>
      </div>

      {/* Security Status Alert */}
      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-sm flex items-start gap-3">
        <span className="text-2xl">🛡️</span>
        <div>
          <h4 className="font-bold">
            {t(
              'حالة درع الحماية السيبراني: نشط ومؤمن 100%',
              'Perimeter Security Status: Active & Enforced',
            )}
          </h4>
          <p className="text-xs text-emerald-700 mt-1">
            {t(
              'كافة محاولات التسلل وانتهاك حدود البيانات تم صدها وحجبها آلياً بواسطة طبقة الأمان المركزية.',
              'All unauthorized intrusion attempts and cross-tenant access violations were blocked automatically by kernel security guards.',
            )}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <div className="flex items-center gap-4">
          <label className="text-xs font-semibold text-slate-600">
            {t('تصفية حسب مستوى الخطورة:', 'Filter by Severity:')}
          </label>
          <div className="flex gap-2">
            {['all', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((s) => (
              <button
                key={s}
                onClick={() => setSeverityFilter(s)}
                className={`px-3 py-1 rounded text-xs font-semibold transition ${
                  severityFilter === s
                    ? 'bg-[#006699] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {s === 'all' ? t('الكل', 'All') : s}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Events Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('الوقت', 'Timestamp')}</th>
                <th className="px-4 py-3">{t('مستوى التهديد', 'Severity')}</th>
                <th className="px-4 py-3">{t('نوع الحدث الأمني', 'Security Event')}</th>
                <th className="px-4 py-3">{t('مصدر الهجوم / IP', 'Source IP')}</th>
                <th className="px-4 py-3">{t('الإجراء الدفاعي المتخذ', 'Mitigation Action')}</th>
                <th className="px-4 py-3">{t('التفاصيل', 'Details')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {t('جاري جلب سجل الأحداث الأمنية...', 'Loading security events...')}
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {new Date(evt.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">{getSeverityBadge(evt.severity)}</td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800">
                      {evt.eventType}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{evt.sourceIp}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        🛡️ {evt.actionTaken}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{evt.details}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {t('لا توجد أحداث أمنية تطابق المعيار المحدد', 'No security events found')}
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
