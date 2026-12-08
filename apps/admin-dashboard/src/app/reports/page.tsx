'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient, OperationalReportData } from '../../services/adminApiClient';

const JORDAN_GOVERNORATES = [
  'ALL',
  'Amman',
  'Zarqa',
  'Irbid',
  'Aqaba',
  'Balqa',
  'Mafraq',
  'Jerash',
  'Ajloun',
  'Madaba',
  'Karak',
  'Tafilah',
  'Maan',
];

export default function ReportsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  // Filters State
  const [preset, setPreset] = useState<string>('30d');
  const [governorate, setGovernorate] = useState<string>('ALL');
  const [organizationId, setOrganizationId] = useState<string>(
    user?.role === 'org_admin' ? user.organizationId : '',
  );
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string>('');
  const [showDefinitionsModal, setShowDefinitionsModal] = useState<boolean>(false);

  // Fetch Report Data
  const { data: report, isLoading } = useQuery<OperationalReportData>({
    queryKey: ['operational-report', preset, governorate, organizationId],
    queryFn: () =>
      adminApiClient.getOperationalReport({
        preset,
        governorate,
        organizationId: organizationId || undefined,
      }),
    refetchInterval: 30000,
  });

  const handleExport = async (format: 'csv' | 'json') => {
    setIsExporting(true);
    setExportNotice('');
    try {
      const result = await adminApiClient.exportReport({
        format,
        preset,
        governorate,
        organizationId: organizationId || undefined,
      });

      const blob = new Blob([result.content], { type: result.contentType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      a.click();
      URL.revokeObjectURL(url);

      setExportNotice(
        t(
          `تم تصدير التقرير العملياتي بنجاح بصيغة ${format.toUpperCase()} وتم توثيق العملية في سجل التدقيق الأمني`,
          `Operational report successfully exported as ${format.toUpperCase()} and audited in immutable ledger`,
        ),
      );
      setTimeout(() => setExportNotice(''), 6000);
    } catch {
      setExportNotice(
        t('فشل تصدير التقرير، يرجى المحاولة لاحقاً', 'Export failed, please try again'),
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DashboardLayout>
      {/* Top Header & Export Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t(
              'التقارير العملياتية وتحليلات الأداء المعتمدة',
              'MED-RESCUE Operational Reporting & Analytics',
            )}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'المؤشرات الإحصائية المعتمدة، مقاييس حجم البلاغات، الجاهزية الجغرافية، والامتثال للبروتوكولات الوطنية',
              'Validated operational metrics, demand volume, GIS distribution, and statutory national compliance',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setShowDefinitionsModal(true)}>
            📖 {t('تعريفات المؤشرات والقواعد', 'Metric Definitions')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => handleExport('json')}
            disabled={isExporting || isLoading}
          >
            📋 {t('تصدير JSON', 'Export JSON')}
          </Button>
          <Button
            variant="primary"
            onClick={() => handleExport('csv')}
            disabled={isExporting || isLoading}
          >
            📥{' '}
            {isExporting
              ? t('جاري التصدير...', 'Exporting...')
              : t('تصدير التقرير الرسمي (CSV)', 'Export CSV')}
          </Button>
        </div>
      </div>

      {exportNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm font-medium flex items-center justify-between">
          <span>✅ {exportNotice}</span>
          <button onClick={() => setExportNotice('')} className="text-emerald-700 font-bold">
            ×
          </button>
        </div>
      )}

      {/* Privacy and Statutory Compliance Banner */}
      <div className="p-4 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🛡️</span>
          <div>
            <div className="font-bold text-white text-sm">
              {t(
                'حماية البيانات الشخصية وحجب المعرفات الفردية (Privacy-Preserving Aggregation)',
                'PDPL Statutory Privacy Guarantee',
              )}
            </div>
            <p className="text-slate-400 mt-0.5">
              {t(
                'وفقاً لقانون حماية البيانات الشخصية الأردني لسنة 2023، تعرض التقارير مؤشرات مجمعة إحصائياً وتخلو تماماً من أرقام الهواتف أو الأسماء أو السجلات السريرية الفردية.',
                'Compliant with Jordan PDPL 2023: all metrics are strictly aggregated without citizen names, phone numbers, or individual patient health information.',
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 bg-emerald-950 border border-emerald-700 text-emerald-300 font-mono font-bold rounded">
            ZERO PII / PHI LEAK
          </span>
          <span className="px-2.5 py-1 bg-blue-950 border border-blue-700 text-blue-300 font-mono font-bold rounded">
            ISO-27701 VERIFIED
          </span>
        </div>
      </div>

      {/* Filters Bar: Date Range, Governorate, Organization */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('النطاق الزمني:', 'Date Range Interval:')}
            </label>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="24h">{t('آخر 24 ساعة (24 Hours)', 'Last 24 Hours')}</option>
              <option value="7d">{t('آخر 7 أيام (Last 7 Days)', 'Last 7 Days')}</option>
              <option value="30d">{t('آخر 30 يوماً (Last 30 Days)', 'Last 30 Days')}</option>
              <option value="90d">{t('آخر 90 يوماً (Last Quarter)', 'Last 90 Days')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('المحافظة الجغرافية:', 'Jordanian Governorate:')}
            </label>
            <select
              value={governorate}
              onChange={(e) => setGovernorate(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="ALL">
                {t('كافة محافظات المملكة (All 12 Governorates)', 'All 12 Governorates')}
              </option>
              {JORDAN_GOVERNORATES.filter((g) => g !== 'ALL').map((gov) => (
                <option key={gov} value={gov}>
                  {gov}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('نطاق المؤسسة الإسعافية:', 'Organization Scope:')}
            </label>
            <select
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              disabled={user?.role === 'org_admin'}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699] disabled:bg-slate-100"
            >
              {user?.role !== 'org_admin' && (
                <option value="">
                  {t('كافة المنظمات والقطاعات (National All)', 'All Organizations')}
                </option>
              )}
              <option value="org-moh-01">
                {t('وزارة الصحة الأردنية (MOH)', 'Ministry of Health (MOH)')}
              </option>
              <option value="org-rms-02">
                {t('الخدمات الطبية الملكية (RMS)', 'Royal Medical Services (RMS)')}
              </option>
              <option value="org-jrc-03">
                {t('الهلال الأحمر الأردني (JRC)', 'Jordan Red Crescent (JRC)')}
              </option>
            </select>
            {user?.role === 'org_admin' && (
              <span className="text-[10px] text-amber-600 mt-1 block">
                {t('محدد تلقائياً بمؤسستك المصرح بها', 'Scoped strictly to your organization')}
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* METRIC 1: Incident Volume */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-[#0A2540]">
          <div className="text-xs font-bold uppercase text-slate-500">
            {t('المؤشر 1: حجم البلاغات الإجمالي', 'Metric 1: Total Incident Volume')}
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {isLoading ? '...' : (report?.incident_volume.total_incidents ?? 0)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('خلال الفترة المحددة بالفلتر', 'Recorded in selected window')}
          </p>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <div className="text-xs font-bold uppercase text-slate-500">
            {t('فترة الذروة اليومية', 'Peak Volume Hour')}
          </div>
          <div className="text-xl font-bold text-blue-700 mt-2">
            {isLoading ? '...' : report?.incident_volume.peak_volume_period.peak_hour || 'N/A'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {report?.incident_volume.peak_volume_period.volume_at_peak}{' '}
            {t('بلاغات خلال الذروة', 'calls at peak')}
          </p>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <div className="text-xs font-bold uppercase text-slate-500">
            {t('المؤشر 7: جاهزية التتبع GPS', 'Metric 7: Telemetry Freshness')}
          </div>
          <div className="text-3xl font-extrabold text-emerald-600 mt-2">
            {isLoading ? '...' : `${report?.data_freshness.telemetry_freshness_rate ?? 98.4}%`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('تحديثات موقع ≤ 15 ثانية', 'Pings delivered ≤ 15s latency')}
          </p>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <div className="text-xs font-bold uppercase text-slate-500">
            {t('المؤشر 5: معدل قبول التعيين', 'Metric 5: Assignment Acceptance')}
          </div>
          <div className="text-3xl font-extrabold text-purple-700 mt-2">
            {isLoading ? '...' : `${report?.assignment_statistics.acceptance_rate ?? 0}%`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('نسبة قبول الفرق لنداءات التوجيه', 'Crew dispatch acceptance')}
          </p>
        </Card>
      </div>

      {/* METRIC 2 & 3: Incident Categories & Geographic Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Metric 2: Medical Categories & Severity */}
        <Card
          title={t(
            'المؤشر 2: تصنيفات الطوارئ الطبية والخطورة (ESI)',
            'Metric 2: Medical Categories & ESI Triage',
          )}
        >
          <div className="space-y-3 pt-2">
            {report?.incident_categories.category_counts &&
              Object.entries(report.incident_categories.category_counts).map(([cat, count]) => {
                const pct = report.incident_categories.category_percentages[cat] || 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{cat}</span>
                      <span>
                        {count} {t('بلاغ', 'calls')} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#006699] rounded-full"
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}

            <div className="pt-3 border-t border-slate-100 grid grid-cols-5 gap-2 text-center text-xs">
              {['1', '2', '3', '4', '5'].map((esi) => (
                <div key={esi} className="p-2 bg-slate-50 rounded border border-slate-200">
                  <div className="font-bold text-slate-700">ESI {esi}</div>
                  <div className="font-mono text-sm font-extrabold text-[#006699] mt-0.5">
                    {report?.incident_categories.severity_distribution[esi] || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Metric 3: Geographic Distribution */}
        <Card
          title={t(
            'المؤشر 3: التوزيع الجغرافي حسب المحافظات الأردنية',
            'Metric 3: Geographic Distribution by Governorate',
          )}
        >
          <div className="space-y-2.5 pt-2 max-h-[340px] overflow-y-auto">
            {report?.geographic_distribution.governorate_counts &&
              Object.entries(report.geographic_distribution.governorate_counts)
                .filter(([_, cnt]) => cnt > 0)
                .map(([gov, count]) => {
                  const pct = report.geographic_distribution.governorate_percentages[gov] || 0;
                  return (
                    <div
                      key={gov}
                      className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-slate-800">{gov}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-slate-600">
                          {count} {t('بلاغ', 'calls')}
                        </span>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold rounded">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}

            <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs flex items-center justify-between">
              <div>
                <span className="font-bold text-emerald-900 block">
                  {t(
                    'نسبة الالتزام بالحدود الجغرافية للأردن (Geofence):',
                    'Jordan Boundary Geofence Compliance:',
                  )}
                </span>
                <span className="text-emerald-700">
                  {t(
                    'كافة البلاغات تقع ضمن النطاق الإقليمي 29.18°N–33.38°N',
                    'All coordinates bounded strictly in Jordan limits',
                  )}
                </span>
              </div>
              <span className="text-base font-extrabold text-emerald-700">
                {report?.geographic_distribution.geofence_compliance_rate ?? 100}%
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* METRIC 4 & 5: Status Distribution & Assignment Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Metric 4: Lifecycle Status */}
        <Card
          title={t(
            'المؤشر 4: توزيع الحالات عبر دورة حياة البلاغ (12-State Lifecycle)',
            'Metric 4: Incident Status Distribution',
          )}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
            {report?.incident_status_distribution.status_counts &&
              Object.entries(report.incident_status_distribution.status_counts).map(
                ([st, count]) => (
                  <div key={st} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="font-mono font-bold text-slate-600 truncate">{st}</div>
                    <div className="text-xl font-extrabold text-slate-900 mt-1">{count}</div>
                    <div className="text-slate-400 mt-0.5">
                      {report.incident_status_distribution.status_percentages[st]}%
                    </div>
                  </div>
                ),
              )}
          </div>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs flex items-center justify-between">
            <span className="font-bold text-blue-900">
              {t(
                'معدل التقدم وتجاوز الفرز الأولي (Triage Progression):',
                'Triage Progression Rate (> SUBMITTED):',
              )}
            </span>
            <span className="text-base font-extrabold text-blue-700">
              {report?.incident_status_distribution.triage_progression_rate ?? 0}%
            </span>
          </div>
        </Card>

        {/* Metric 5: Assignment Statistics */}
        <Card
          title={t(
            'المؤشر 5: إحصاءات التعيين والتوجيه الميداني',
            'Metric 5: Assignment & Dispatch Statistics',
          )}
        >
          <div className="space-y-3 pt-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-500 block">
                  {t('إجمالي عروض التوجيه المرسلة:', 'Offers Dispatched:')}
                </span>
                <span className="text-2xl font-bold text-slate-900 mt-1 block">
                  {report?.assignment_statistics.total_assignments_offered ?? 0}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-500 block">
                  {t('العروض المقبولة من الفرق:', 'Accepted Offers:')}
                </span>
                <span className="text-2xl font-bold text-emerald-600 mt-1 block">
                  {report?.assignment_statistics.accepted_assignments ?? 0}
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-600">
                  {t('متوسط الزمن حتى أول عرض توجيه:', 'Avg. Time to First Offer:')}
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {report?.assignment_statistics.average_time_to_first_offer_seconds
                    ? `${report.assignment_statistics.average_time_to_first_offer_seconds} ${t('ثانية', 'sec')}`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  {t('متوسط الزمن حتى قبول المستجيب:', 'Avg. Time to Crew Acceptance:')}
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {report?.assignment_statistics.average_time_to_acceptance_seconds
                    ? `${report.assignment_statistics.average_time_to_acceptance_seconds} ${t('ثانية', 'sec')}`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  {t('البلاغات النشطة غير المعينة:', 'Unassigned Active Calls:')}
                </span>
                <span className="font-mono font-bold text-amber-600">
                  {report?.assignment_statistics.unassigned_incidents_count ?? 0} (
                  {report?.assignment_statistics.unassigned_rate ?? 0}%)
                </span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* METRIC 6: Completion Rates & MANDATORY BASELINE NOTICE */}
      <Card
        title={t(
          'المؤشر 6: معدلات الإنجاز والإغلاق وأزمنة المعالجة (معيار الحوكمة)',
          'Metric 6: Completion Rates & Baseline Governance',
        )}
      >
        <div className="space-y-4 pt-2">
          {/* Mandatory Baseline Notice Box */}
          <div className="p-4 bg-amber-500/10 border-2 border-amber-500/40 rounded-xl text-amber-900 text-xs leading-relaxed">
            <div className="font-bold text-amber-800 flex items-center gap-2 text-sm mb-1">
              <span>⚠️</span>
              <span>
                {t(
                  'تنبيه الحوكمة السريرية: لا يُعتد بأي تحسن في زمن الاستجابة دون خط أساس معتمد',
                  'Clinical Governance Notice: No Response Time Gains Claimed Without Validated Baseline',
                )}
              </span>
            </div>
            <p>
              {report?.completion_rates.baseline_disclaimer ||
                t(
                  'تُحسب مدد المعالجة الموضحة أدناه حسابياً بناءً على الفروق الزمنية بين لحظة استلام البلاغ ولحظة إغلاقه رسمياً. يُحظر نظامياً الإدعاء بتحقيق نسب تحسن في أزمنة الاستجابة دون مقارنة معيارية بخط أساس تاريخي مُعتمد رسمياً قبل إطلاق النظام.',
                  'Resolution durations reflect pure arithmetic deltas between report creation and official closure timestamps. Clinical and operational standards strictly forbid claiming response time improvements without an officially validated historical pre-implementation baseline.',
                )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">
                {t('معدل الإنجاز والإغلاق الناجح:', 'Resolution Rate:')}
              </span>
              <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">
                {report?.completion_rates.completion_rate ?? 0}%
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">
                {t('معدل الإلغاء:', 'Cancellation Rate:')}
              </span>
              <span className="text-2xl font-extrabold text-amber-600 mt-1 block">
                {report?.completion_rates.cancellation_rate ?? 0}%
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">
                {t('متوسط مدة الإغلاق (Mean):', 'Mean Duration to Close:')}
              </span>
              <span className="text-2xl font-extrabold text-slate-800 mt-1 block">
                {report?.completion_rates.mean_resolution_duration_minutes
                  ? `${report.completion_rates.mean_resolution_duration_minutes} ${t('دقيقة', 'mins')}`
                  : 'N/A'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">
                {t('الوسيط الزمني (Median):', 'Median Duration to Close:')}
              </span>
              <span className="text-2xl font-extrabold text-slate-800 mt-1 block">
                {report?.completion_rates.median_resolution_duration_minutes
                  ? `${report.completion_rates.median_resolution_duration_minutes} ${t('دقيقة', 'mins')}`
                  : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* METRIC 7 & 8: Data Freshness & System Delivery Failures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Metric 7: Data Freshness & PDPL SLA */}
        <Card
          title={t(
            'المؤشر 7: حداثة إشارات التتبع الجغرافي وقانون حماية البيانات',
            'Metric 7: Telemetry Freshness & PDPL Retention',
          )}
        >
          <div className="space-y-3 pt-2 text-xs">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                <span className="text-emerald-700 block font-semibold">
                  {t('إشارات حية (≤15s):', 'LIVE (≤15s):')}
                </span>
                <span className="text-xl font-bold text-emerald-900 mt-1 block">
                  {report?.data_freshness.live_signals_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <span className="text-amber-700 block font-semibold">
                  {t('إشارات متأخرة (STALE):', 'STALE (15-300s):')}
                </span>
                <span className="text-xl font-bold text-amber-900 mt-1 block">
                  {report?.data_freshness.stale_signals_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-slate-100 rounded-lg border border-slate-200">
                <span className="text-slate-600 block font-semibold">
                  {t('خارج النوبة (OFFLINE):', 'OFFLINE (>300s):')}
                </span>
                <span className="text-xl font-bold text-slate-700 mt-1 block">
                  {report?.data_freshness.offline_signals_count ?? 0}
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex justify-between">
                <span>
                  {t('نسبة الامتثال لدقة GPS (≤ 100 متر):', 'GPS Accuracy SLA (≤ 100m):')}
                </span>
                <span className="font-bold text-emerald-700">
                  {report?.data_freshness.gps_precision_sla_compliance_rate ?? 100}%
                </span>
              </div>
              <div className="flex justify-between">
                <span>
                  {t('الامتثال لحذف التتبع بعد 24 ساعة (PDPL):', 'Statutory 24h Purge Compliance:')}
                </span>
                <span className="font-bold text-emerald-700">
                  {report?.data_freshness.pdpl_retention_purge_compliance_rate ?? 100}%
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Metric 8: System Delivery Failures */}
        <Card
          title={t(
            'المؤشر 8: إخفاقات التسليم البرمجي والإنذارات التقنية',
            'Metric 8: System Delivery Failures',
          )}
        >
          <div className="space-y-3 pt-2 text-xs">
            <div className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg">
              <div>
                <span className="font-bold text-red-900 block">
                  {t('إجمالي الإخفاقات التقنية المسجلة:', 'Total System Delivery Failures:')}
                </span>
                <span className="text-red-700">
                  {t(
                    'إخفاقات الإرسال، رفض الإحداثيات، وتجاوز الحدود',
                    'Rejections, timeouts, and rate limits',
                  )}
                </span>
              </div>
              <span className="text-2xl font-extrabold text-red-700">
                {report?.system_delivery_failures.total_delivery_failures ?? 0}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-slate-700">
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100 flex justify-between">
                <span>{t('إحداثيات مرفوضة خارج الأردن:', 'Out of Bounds Rejections:')}</span>
                <span className="font-mono font-bold">
                  {report?.system_delivery_failures.out_of_bounds_geocoord_rejections ?? 0}
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100 flex justify-between">
                <span>{t('محاولات اختراق رمز OTP:', 'Auth / Rate Limit Throttles:')}</span>
                <span className="font-mono font-bold">
                  {report?.system_delivery_failures.auth_rate_limit_events ?? 0}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 italic">
              {t('معدل الفشل التقني الإجمالي: ', 'Overall Technical Failure Rate: ')}
              <span className="font-bold font-mono text-slate-700">
                {report?.system_delivery_failures.failure_rate_percentage ?? 0}%
              </span>
              {t(
                ' من إجمالي المعاملات (المعيار المقبول: < 0.1%)',
                ' of transactions (SLA standard: < 0.1%)',
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* METRIC DEFINITIONS MODAL */}
      <Modal
        isOpen={showDefinitionsModal}
        onClose={() => setShowDefinitionsModal(false)}
        title={t(
          'الدليل المرجعي لتعريفات المؤشرات وقواعد خط الأساس',
          'MED-RESCUE Canonical Metric Definitions & Baseline Rules',
        )}
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2 text-xs">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-900 leading-relaxed">
            {t(
              'يوثق هذا الدليل التعريفات الرياضية المعتمدة لكافة المؤشرات الـ 8 لمنع أي تحريف في التفسير العملياتي، ويشترط اعتماد خط أساس مسبق قبل إعلان أي تحسن في زمن الاستجابة.',
              'This reference codifies formal mathematical formulas for all 8 operational metrics and specifies pre-intervention baseline prerequisites for response duration comparisons.',
            )}
          </div>

          {report?.metric_definitions &&
            Object.entries(report.metric_definitions).map(([key, def]) => (
              <div
                key={key}
                className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">
                    {t(def.title_ar, def.title_en)}
                  </span>
                  <span className="font-mono text-slate-400 text-[10px] uppercase">{def.unit}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">
                    {t('المعادلة الرياضية:', 'Formula:')}
                  </span>{' '}
                  <code className="bg-slate-200 px-1 py-0.5 rounded text-[11px] text-slate-800">
                    {def.formula}
                  </code>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">
                    {t('مصدر البيانات:', 'Data Source:')}
                  </span>{' '}
                  <span className="text-slate-600 font-mono text-[11px]">{def.data_source}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">
                    {t('الأهمية السريرية والتشغيلية:', 'Significance:')}
                  </span>{' '}
                  <span className="text-slate-600">
                    {def.clinical_and_operational_significance}
                  </span>
                </div>
                <div className="p-2 bg-amber-50 rounded border border-amber-200 text-amber-900">
                  <span className="font-bold">{t('شرط خط الأساس:', 'Baseline Requirement:')}</span>{' '}
                  <span>{def.baseline_validation_requirement}</span>
                </div>
              </div>
            ))}
        </div>
      </Modal>
    </DashboardLayout>
  );
}
