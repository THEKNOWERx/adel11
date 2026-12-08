'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { LiveIndicator } from '../../components/ui/Badge';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient } from '../../services/adminApiClient';

export default function RespondersPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [orgFilter, setOrgFilter] = useState<string>('all');
  const [dutyFilter, setDutyFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const {
    data: responders,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['responders-management', orgFilter, dutyFilter, user?.organizationId],
    queryFn: () => adminApiClient.getResponders(),
  });

  const filteredResponders = (responders || []).filter((resp) => {
    if (orgFilter !== 'all' && resp.organizationId !== orgFilter) return false;
    if (dutyFilter !== 'all' && resp.dutyStatus !== dutyFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        resp.fullName.toLowerCase().includes(q) ||
        resp.syndicateId.toLowerCase().includes(q) ||
        resp.phone.includes(q) ||
        resp.organizationName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('إدارة المستجيبين والكوادر الإسعافية', 'Emergency Responders Management')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'سجل المسعفين المعتمدين، التحقق من مزاولة المهنة، وحالات نوبات العمل النشطة',
              'Verified medical personnel registry, syndicate licensing, and active duty management',
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="secondary" onClick={() => refetch()}>
            🔄 {t('تحديث البيانات', 'Refresh')}
          </Button>
        </div>
      </div>

      {/* Filter and Metrics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500 uppercase">
            {t('إجمالي الكوادر المسجلة', 'Total Responders')}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{responders?.length || 0}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 uppercase">
            {t('على رأس العمل الآن', 'On Duty Now')}
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {responders?.filter((r) => r.dutyStatus === 'on_duty').length || 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 uppercase">
            {t('مزاولة مهنة موثقة', 'Syndicate Verified')}
          </div>
          <div className="text-2xl font-bold text-blue-600 mt-1">
            {responders?.filter((r) => r.isVerified).length || 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 uppercase">
            {t('حماية البيانات PDPL', 'PDPL Privacy')}
          </div>
          <div className="text-sm font-semibold text-emerald-700 mt-1">
            {t('تتبع نوبة العمل فقط', 'Duty-only tracking')}
          </div>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('البحث بالاسم أو رقم النقابة', 'Search Name / License')}
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'ابحث بالاسم أو رقم المزاولة...',
                'Search by name, syndicate ID, phone...',
              )}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#006699]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('المؤسسة التابع لها', 'Organization')}
            </label>
            <select
              value={orgFilter}
              onChange={(e) => setOrgFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="all">{t('كافة المؤسسات والجهات', 'All Organizations')}</option>
              <option value="org-moh-01">{t('وزارة الصحة الأردنية', 'Ministry of Health')}</option>
              <option value="org-rms-02">
                {t('الخدمات الطبية الملكية', 'Royal Medical Services')}
              </option>
              <option value="org-jrc-03">
                {t('الهلال الأحمر الأردني', 'Jordan Red Crescent')}
              </option>
              <option value="org-prv-04">
                {t('مستشفى الاستقلال (طوارئ خاصة)', 'Istiklal Hospital')}
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('حالة النوبة', 'Duty Status')}
            </label>
            <select
              value={dutyFilter}
              onChange={(e) => setDutyFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="all">{t('كافة الحالات', 'All States')}</option>
              <option value="on_duty">{t('على رأس العمل (On Duty)', 'On Duty')}</option>
              <option value="off_duty">{t('خارج النوبة (Off Duty)', 'Off Duty')}</option>
              <option value="break">{t('استراحة مؤقتة (On Break)', 'On Break')}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Responders Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('المستجيب', 'Responder')}</th>
                <th className="px-4 py-3">{t('رقم مزاولة المهنة', 'Syndicate ID')}</th>
                <th className="px-4 py-3">{t('الجهة التابع لها', 'Organization')}</th>
                <th className="px-4 py-3">{t('حالة النوبة', 'Duty Status')}</th>
                <th className="px-4 py-3">{t('حالة التوثيق', 'Credential Status')}</th>
                <th className="px-4 py-3">{t('جاهزية الموقع GPS', 'Telemetry Signal')}</th>
                <th className="px-4 py-3 text-center">{t('الإجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t('جاري جلب سجل الكوادر...', 'Loading responders...')}
                  </td>
                </tr>
              ) : filteredResponders.length > 0 ? (
                filteredResponders.map((resp) => {
                  let signal: 'LIVE' | 'STALE' | 'OFFLINE' = 'OFFLINE';
                  if (resp.dutyStatus === 'on_duty') {
                    signal = resp.lastLocation ? 'LIVE' : 'STALE';
                  }

                  return (
                    <tr key={resp.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{resp.fullName}</div>
                        <div className="text-xs text-slate-500 font-mono">{resp.phone}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">{resp.syndicateId}</td>
                      <td className="px-4 py-3 text-slate-700">{resp.organizationName}</td>
                      <td className="px-4 py-3">
                        {resp.dutyStatus === 'on_duty' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            {t('على رأس العمل', 'On Duty')}
                          </span>
                        ) : resp.dutyStatus === 'break' ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                            {t('استراحة مؤقتة', 'On Break')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                            {t('خارج النوبة', 'Off Duty')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {resp.isVerified ? (
                          <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            ✓ {t('معتمد رسمياً', 'Verified')}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            ⚠️ {t('قيد التدقيق', 'Pending Review')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <LiveIndicator status={signal} />
                          {resp.lastLocation && (
                            <span className="text-xs font-mono text-slate-400">
                              (±{resp.lastLocation.accuracy}m)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() =>
                            alert(
                              `بطاقة المستجيب: ${resp.fullName}\nرقم المزاولة: ${resp.syndicateId}\nالمؤسسة: ${resp.organizationName}`,
                            )
                          }
                          className="px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-700 rounded hover:bg-slate-200 transition"
                        >
                          {t('تفاصيل السجل', 'View Record')}
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t(
                      'لا يوجد مستجيبون يطابقون خيارات التصفية',
                      'No responders found matching criteria',
                    )}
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
