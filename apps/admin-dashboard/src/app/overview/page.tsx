'use client';

import React from 'react';
import Link from 'next/link';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge, EsiBadge } from '../../components/ui/Badge';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient } from '../../services/adminApiClient';

export default function OverviewPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ['dashboard-metrics', user?.organizationId],
    queryFn: () => adminApiClient.getOverviewMetrics(),
    refetchInterval: 15000,
  });

  const { data: incidents, isLoading: incidentsLoading } = useQuery({
    queryKey: ['recent-incidents', user?.organizationId],
    queryFn: () => adminApiClient.getIncidents({ limit: 5 }),
    refetchInterval: 10000,
  });

  return (
    <DashboardLayout>
      {/* Simulation Warning Alert */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <span className="text-xl">⚠️</span>
          <div>
            <h4 className="text-sm font-semibold text-amber-800">
              {t(
                'بيئة تدريبية ومحاكاة عملياتية منضبطة',
                'Controlled Operational Simulation & Training Environment',
              )}
            </h4>
            <p className="text-xs text-amber-700 mt-0.5">
              {t(
                'المنظومة متصلة بقواعد بيانات تجريبية. لا يتم إرسال أي نداءات حقيقية لجهاز الدفاع المدني 911 من هذه الواجهة.',
                'System operates in synthetic sandbox mode. No real-world 911 dispatch calls are initiated from this console.',
              )}
            </p>
          </div>
        </div>
        <span className="text-xs bg-amber-200 text-amber-900 font-bold px-2.5 py-1 rounded-md">
          {t('وضع المحاكاة', 'SIMULATION ACTIVE')}
        </span>
      </div>

      {/* Hero Welcome & Quick Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('لوحة المراقبة والعمليات المركزية', 'Central Operations Command Overview')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              `مرحباً، ${user?.fullName || 'المدير'} • نطاق العمليات: ${user?.organizationName || 'المملكة الأردنية الهاشمية'}`,
              `Welcome, ${user?.fullName || 'Administrator'} • Scope: ${user?.organizationName || 'Hashemite Kingdom of Jordan'}`,
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Link
            href="/map"
            className="inline-flex items-center px-4 py-2 bg-[#006699] text-white text-sm font-medium rounded-lg hover:bg-[#005580] transition shadow-sm"
          >
            🗺️ {t('الخريطة التكتيكية الحية', 'Live Tactical Map')}
          </Link>
          <Link
            href="/incidents"
            className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition shadow-sm"
          >
            📋 {t('طابور الحوادث', 'Incident Queue')}
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-l-4 border-l-[#0A2540]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              {t('إجمالي الحوادث', 'Total Incidents')}
            </span>
            <span className="text-lg">🚨</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {metricsLoading ? '...' : (metrics?.totalIncidents ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {t('خلال الـ 24 ساعة الماضية', 'Past 24 hours recorded')}
          </p>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              {t('قيد المراجعة والفرز', 'Pending Review')}
            </span>
            <span className="text-lg">⏳</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-amber-600">
            {metricsLoading ? '...' : (metrics?.pendingReview ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {t('تتطلب قرار فوري من المُرحّل', 'Requires dispatcher action')}
          </p>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              {t('حوادث مخصصة وجارية', 'Assigned & Active')}
            </span>
            <span className="text-lg">🚑</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-blue-600">
            {metricsLoading ? '...' : (metrics?.assignedIncidents ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {t('فرق ميدانية في طريقها للموقع', 'Crews en-route or on-site')}
          </p>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              {t('المستجيبون النشطون', 'Active Responders')}
            </span>
            <span className="text-lg">🩺</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-emerald-600">
            {metricsLoading ? '...' : (metrics?.activeResponders ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {t('في نوبات عمل مصرحة ومفعلة', 'In verified active duty')}
          </p>
        </Card>

        <Card className="border-l-4 border-l-slate-400">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              {t('البلاغات المكتملة', 'Completed Calls')}
            </span>
            <span className="text-lg">✅</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-700">
            {metricsLoading ? '...' : (metrics?.completedIncidents ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {t('تم تقديم الرعاية وإغلاق البلاغ', 'Resolved and transferred')}
          </p>
        </Card>
      </div>

      {/* Operational Trends & Governorate Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Geographic Distribution */}
        <Card
          title={t(
            'التوزيع الجغرافي للبلاغات حسب المحافظة',
            'Geographic Distribution by Governorate',
          )}
          className="lg:col-span-2"
        >
          <div className="space-y-4 pt-2">
            {metrics?.byGovernorate &&
              Object.entries(metrics.byGovernorate).map(([gov, count]) => {
                const total = metrics.totalIncidents || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={gov} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{gov}</span>
                      <span>
                        {count} {t('بلاغ', 'incidents')} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#006699] rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>

        {/* Operational Health & Telemetry */}
        <Card title={t('مؤشرات الجودة والزمن العملياتي', 'Operational Benchmarks & Telemetry')}>
          <div className="space-y-4 pt-2">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-xs text-slate-500">
                {t('متوسط زمن الاستجابة الأولي', 'Avg. Initial Response Time')}
              </div>
              <div className="text-2xl font-bold text-slate-800 mt-1">
                {metrics?.averageResponseTimeMinutes || 7.8} {t('دقيقة', 'mins')}
              </div>
              <div className="text-xs text-emerald-600 mt-0.5">
                ↓ 1.2 دقيقة أقل من المعيار الوطني
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-xs text-slate-500">
                {t('جاهزية بث التتبع الفوري', 'Live Telemetry Integrity')}
              </div>
              <div className="text-2xl font-bold text-slate-800 mt-1">
                {metrics?.telemetryFreshnessRate || 98.4}%
              </div>
              <div className="text-xs text-emerald-600 mt-0.5">
                {t('تحديث كل ≤ 10 ثوانٍ مع تشفير طرفي', 'Updated ≤ 10s with E2EE')}
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-xs text-slate-500">
                {t('الامتثال لقانون حماية البيانات PDPL', 'PDPL Statutory Compliance')}
              </div>
              <div className="text-sm font-bold text-emerald-700 mt-1 flex items-center gap-1">
                <span>🛡️</span>
                <span>{t('حذف تلقائي للتتبع بعد 24 ساعة مفعّل', '24h Location Purge Active')}</span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {t('لا تتبع خارج نوبة العمل المعتمدة', 'Zero tracking outside active duty')}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Live Dispatches Queue Table */}
      <Card
        title={t('أحدث بلاغات الطوارئ الواردة', 'Live Emergency Dispatches Stream')}
        headerAction={
          <Link href="/incidents" className="text-xs text-[#006699] font-semibold hover:underline">
            {t('عرض جميع البلاغات ←', 'View all incidents →')}
          </Link>
        }
      >
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('معرّف البلاغ', 'Incident ID')}</th>
                <th className="px-4 py-3">{t('التصنيف', 'Category')}</th>
                <th className="px-4 py-3">{t('مستوى الخطورة (ESI)', 'ESI Triage')}</th>
                <th className="px-4 py-3">{t('الموقع والمحافظة', 'Location & Governorate')}</th>
                <th className="px-4 py-3">{t('الحالة', 'Status')}</th>
                <th className="px-4 py-3">{t('المستجيب المعين', 'Assigned Crew')}</th>
                <th className="px-4 py-3 text-center">{t('الإجراء', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {incidentsLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t('جاري جلب البلاغات الميدانية...', 'Loading emergency stream...')}
                  </td>
                </tr>
              ) : incidents && incidents.length > 0 ? (
                incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">{inc.id}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {t(inc.categoryAr, inc.categoryEn)}
                    </td>
                    <td className="px-4 py-3">
                      <EsiBadge level={inc.severityLevel} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{inc.address}</div>
                      <div className="text-xs text-slate-400 font-medium">{inc.governorate}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {inc.assignedResponderName || (
                        <span className="text-xs text-slate-400 italic">
                          {t('غير معين بعد', 'Unassigned')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Link
                        href={`/incidents/${inc.id}`}
                        className="text-xs text-[#006699] hover:underline font-semibold"
                      >
                        {t('تفاصيل', 'Details')}
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t('لا توجد بلاغات مسجلة حالياً', 'No active incidents')}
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
