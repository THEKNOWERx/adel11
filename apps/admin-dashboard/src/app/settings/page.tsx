'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { adminApiClient } from '../../services/adminApiClient';

export default function SettingsPage() {
  const { t, locale, setLocale } = useLanguage();
  const { user } = useAuth();

  const [purgeStatus, setPurgeStatus] = useState<string>('');
  const [isPurging, setIsPurging] = useState<boolean>(false);
  const [simulationMode, setSimulationMode] = useState<boolean>(true);
  const [gpsJitterFilter, setGpsJitterFilter] = useState<boolean>(true);

  const handleRunPurge = async () => {
    setIsPurging(true);
    setPurgeStatus('');
    try {
      const res = await adminApiClient.purgeExpiredLocations();
      setPurgeStatus(
        t(
          `اكتملت عملية التطهير بنجاح: تم حذف ${res.purgedRecords} سجلاً متقادماً تجاوزت 24 ساعة وفقاً لقانون PDPL الأردني.`,
          `Purge completed: ${res.purgedRecords} location records older than 24h statutory window successfully deleted.`,
        ),
      );
    } catch {
      setPurgeStatus(t('فشل تشغيل عملية التطهير.', 'Failed to execute retention purge.'));
    } finally {
      setIsPurging(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('إعدادات المنظومة وسياسات الامتثال', 'System Settings & Compliance Policies')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'معايير الأمان، بيئة المحاكاة، وسياسة الحذف الدوري للمواقع الجغرافية وفق القانون الأردني',
              'Security controls, operational simulation flags, and Jordan PDPL data retention management',
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Statutory 24-Hour PDPL Retention */}
        <Card
          title={t(
            'سياسة حذف بيانات المواقع (PDPL 24-Hour Retention)',
            'Jordan PDPL Location Data Retention',
          )}
        >
          <div className="space-y-4 pt-2">
            <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-700 leading-relaxed border border-slate-200">
              {t(
                'تنص المادة القانونية على عدم الاحتفاظ ببيانات التتبع الجغرافي للمستجيبين لأكثر من 24 ساعة من انتهاء نوبة العمل، لمنع أي تتبع غير مبرر أو انتهاك لخصوصية الكوادر.',
                'Mandated by the Jordan Personal Data Protection Law (PDPL): responder high-resolution GPS telemetry must be purged within 24 hours of duty conclusion.',
              )}
            </div>

            <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div>
                <span className="text-xs font-bold text-emerald-900 block">
                  {t('المجدول الآلي للتطهير:', 'Automated Purge Cron:')}
                </span>
                <span className="text-xs text-emerald-700">
                  {t('يعمل كل 60 دقيقة في الخلفية', 'Runs every 60 minutes via background daemon')}
                </span>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 bg-emerald-200 text-emerald-900 rounded">
                ACTIVE
              </span>
            </div>

            {purgeStatus && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs font-medium text-blue-900">
                ✅ {purgeStatus}
              </div>
            )}

            <Button
              variant="danger"
              className="w-full"
              disabled={isPurging}
              onClick={handleRunPurge}
            >
              {isPurging
                ? t('جاري تشغيل التطهير الحتمي...', 'Executing Purge...')
                : t(
                    'تشغيل التطهير اليدوي الفوري (Purge Expired Locations)',
                    'Run Manual Retention Purge Now',
                  )}
            </Button>
          </div>
        </Card>

        {/* Operational Safety & Simulation Controls */}
        <Card title={t('ضوابط الأمان وبيئة المحاكاة', 'Operational Safety & Simulation Guards')}>
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div>
                <span className="text-sm font-semibold text-slate-800 block">
                  {t('حاجز المحاكاة العملياتية الصارم', 'Strict Simulation Guardrail')}
                </span>
                <span className="text-xs text-slate-500">
                  {t(
                    'منع أي توجيه حقيقي للدفاع المدني 911',
                    'Block any real-world 911 dispatch calls',
                  )}
                </span>
              </div>
              <input
                type="checkbox"
                checked={simulationMode}
                onChange={(e) => setSimulationMode(e.target.checked)}
                className="w-5 h-5 accent-[#006699]"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div>
                <span className="text-sm font-semibold text-slate-800 block">
                  {t('فلتر تنقية وتثبيت GPS', 'GPS Jitter & Noise Filter')}
                </span>
                <span className="text-xs text-slate-500">
                  {t(
                    'رفض الإحداثيات التي تتجاوز نسبة خطأ 100 متر',
                    'Reject telemetry updates with accuracy > 100m',
                  )}
                </span>
              </div>
              <input
                type="checkbox"
                checked={gpsJitterFilter}
                onChange={(e) => setGpsJitterFilter(e.target.checked)}
                className="w-5 h-5 accent-[#006699]"
              />
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <span className="font-bold text-slate-700 block">
                {t('النطاق الجغرافي المعتمد للأردن:', 'Jordan Geographic Bounds:')}
              </span>
              <div className="font-mono text-slate-600">
                Lat: 29.18° N — 33.38° N | Lon: 34.95° E — 39.31° E
              </div>
              <div className="text-emerald-700 font-semibold mt-1">
                ✓{' '}
                {t(
                  'أي إحداثيات خارج الحدود ترفض تلقائياً بـ 422 Unprocessable',
                  'Out-of-bounds coordinates rejected with 422',
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* User Preferences & Language */}
        <Card title={t('تفضيلات الواجهة واللغة', 'Interface & Localization')}>
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('لغة العرض الأساسية:', 'Default Display Language:')}
              </label>
              <div className="flex gap-3">
                <button
                  onClick={() => setLocale('ar')}
                  className={`flex-1 py-2 px-3 text-sm font-bold rounded-lg border transition ${
                    locale === 'ar'
                      ? 'bg-[#006699] text-white border-[#006699]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  العربية (RTL)
                </button>
                <button
                  onClick={() => setLocale('en')}
                  className={`flex-1 py-2 px-3 text-sm font-bold rounded-lg border transition ${
                    locale === 'en'
                      ? 'bg-[#006699] text-white border-[#006699]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  English (LTR)
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
              <span className="font-bold text-slate-700 block">
                {t('بيانات الجلسة النشطة:', 'Active Session Details:')}
              </span>
              <div className="mt-1 font-mono text-slate-600">
                <div>User ID: {user?.id}</div>
                <div>Role: {user?.role}</div>
                <div>Tenant: {user?.organizationId}</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
