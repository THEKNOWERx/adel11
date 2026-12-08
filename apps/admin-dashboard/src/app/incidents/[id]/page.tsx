'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { StatusBadge, EsiBadge, LiveIndicator } from '../../../components/ui/Badge';
import { useLanguage } from '../../../context/LanguageContext';
import { useQuery, useMutation } from '../../../hooks/useQuery';
import { adminApiClient } from '../../../services/adminApiClient';

export default function IncidentDetailsPage() {
  const { id } = useParams() as { id: string };
  const { t } = useLanguage();

  const [newStatus, setNewStatus] = useState<string>('');
  const [transitionNotes, setTransitionNotes] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');

  const {
    data: incident,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['incident-detail', id],
    queryFn: () => adminApiClient.getIncidentById(id),
    refetchInterval: 10000,
  });

  const statusMutation = useMutation({
    mutationFn: async () => {
      if (!incident || !newStatus) return;
      return adminApiClient.updateIncidentStatus(
        incident.id,
        newStatus,
        transitionNotes || 'تحديث من لوحة التحكم',
      );
    },
    onSuccess: () => {
      setFeedbackMsg(
        t('تم تحديث حالة البلاغ وتسجيلها بنجاح', 'Status successfully updated and audited'),
      );
      setNewStatus('');
      setTransitionNotes('');
      refetch();
      setTimeout(() => setFeedbackMsg(''), 4000);
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-slate-500">
          {t('جاري جلب تفاصيل البلاغ...', 'Loading incident record...')}
        </div>
      </DashboardLayout>
    );
  }

  if (!incident) {
    return (
      <DashboardLayout>
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
          <p className="text-slate-600 font-semibold">
            {t('لم يتم العثور على البلاغ المطلوب', 'Incident not found')}
          </p>
          <Link
            href="/incidents"
            className="mt-4 inline-block text-sm text-[#006699] font-medium hover:underline"
          >
            {t('← العودة لقائمة البلاغات', '← Back to Incidents')}
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Top Navigation & Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Link href="/incidents" className="text-sm text-slate-500 hover:text-slate-800">
              {t('← قائمة البلاغات', '← Incidents')}
            </Link>
            <span className="text-slate-300">/</span>
            <span className="font-mono text-sm font-bold text-slate-900">{incident.id}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            {t(incident.categoryAr, incident.categoryEn)} - {incident.address}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <StatusBadge status={incident.status} />
          <EsiBadge level={incident.severityLevel} />
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm font-medium">
          ✅ {feedbackMsg}
        </div>
      )}

      {/* Main Grid: Details + Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Incident Info & Location */}
        <div className="lg:col-span-2 space-y-6">
          <Card title={t('بيانات البلاغ الميداني', 'Incident Information')}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">
                  {t('رقم البلاغ المركزي', 'Incident ID')}
                </span>
                <span className="font-mono font-bold text-slate-900">{incident.id}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">
                  {t('المحافظة والمنطقة', 'Governorate')}
                </span>
                <span className="font-semibold text-slate-800">{incident.governorate}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">
                  {t('تاريخ وتوقيت البلاغ', 'Reported At')}
                </span>
                <span className="text-slate-800">
                  {new Date(incident.createdAt).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">
                  {t('المصدر / القناة', 'Intake Source')}
                </span>
                <span className="text-slate-800">{incident.source}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500 block">
                  {t('العنوان التفصيلي', 'Full Address')}
                </span>
                <span className="text-slate-800 font-medium">{incident.address}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500 block">
                  {t('الوصف السريري والحالة', 'Clinical Description')}
                </span>
                <p className="mt-1 p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-700 leading-relaxed">
                  {incident.description}
                </p>
              </div>
            </div>
          </Card>

          {/* Location & GIS Details */}
          <Card title={t('المحددات الجغرافية والفضائية', 'Geospatial & GPS Data')}>
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-4 p-3 bg-slate-50 rounded-lg text-xs font-mono">
                <div>
                  <span className="text-slate-400 block">{t('خط العرض Lat', 'Latitude')}</span>
                  <span className="font-bold text-slate-800">
                    {incident.latitude.toFixed(6)}° N
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">{t('خط الطول Lon', 'Longitude')}</span>
                  <span className="font-bold text-slate-800">
                    {incident.longitude.toFixed(6)}° E
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    {t('دقة الإحداثيات', 'GPS Accuracy')}
                  </span>
                  <span className="font-bold text-slate-800">
                    ±{incident.locationAccuracy} {t('متر', 'meters')}
                  </span>
                </div>
              </div>

              <div className="p-3 border border-slate-200 rounded-lg flex items-center justify-between">
                <div className="text-xs text-slate-600">
                  {t(
                    'نظام الإسناد الجغرافي: WGS 84 / Jordan JTM',
                    'Geodetic CRS: WGS 84 / Jordan JTM',
                  )}
                </div>
                <a
                  href={`https://www.google.com/maps?q=${incident.latitude},${incident.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#006699] font-semibold hover:underline"
                >
                  {t('فتح في خرائط خارجية ↗', 'Open External Map ↗')}
                </a>
              </div>
            </div>
          </Card>

          {/* Lifecycle & Status History */}
          <Card title={t('التسلسل الزمني وسجل الحالات الموثق', 'Status Audit Timeline')}>
            <div className="space-y-4">
              {incident.statusHistory && incident.statusHistory.length > 0 ? (
                incident.statusHistory.map((item, idx) => (
                  <div key={idx} className="flex items-start space-x-3 rtl:space-x-reverse text-sm">
                    <div className="mt-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#006699] inline-block" />
                    </div>
                    <div className="flex-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex items-center justify-between">
                        <StatusBadge status={item.status} />
                        <span className="text-xs text-slate-400 font-mono">
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        <span className="font-semibold">{t('المسؤول:', 'Actor:')}</span>{' '}
                        {item.changedBy}
                      </div>
                      {item.notes && (
                        <p className="text-xs text-slate-700 mt-1 italic">"{item.notes}"</p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 italic">
                  {t('لا توجد تغييرات حالة سابقة مسجلة', 'No status changes recorded yet')}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right 1 Col: Assigned Responder & Decision Workflow */}
        <div className="space-y-6">
          {/* Assigned Responder */}
          <Card title={t('المستجيب والطاقم الميداني', 'Assigned Unit & Telemetry')}>
            {incident.assignedResponderName ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {incident.assignedResponderName}
                    </h4>
                    <p className="text-xs text-slate-500 font-mono">
                      {incident.assignedResponderId}
                    </p>
                  </div>
                  <LiveIndicator status="LIVE" />
                </div>
                <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1 text-slate-600">
                  <div className="flex justify-between">
                    <span>{t('حالة النوبة:', 'Duty State:')}</span>
                    <span className="font-semibold text-emerald-700">
                      {t('على رأس العمل', 'On Duty')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('آخر إحداثي مُرسل:', 'Telemetry Age:')}</span>
                    <span className="font-mono text-slate-700">6 {t('ثوانٍ', 'seconds ago')}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-xs text-slate-500">
                  {t('لم يتم تعيين طاقم إسعافي لهذا البلاغ بعد', 'No responder assigned yet')}
                </p>
                <Link
                  href="/incidents"
                  className="mt-2 inline-block text-xs text-[#006699] font-semibold hover:underline"
                >
                  {t('تعيين طاقم من قائمة البلاغات', 'Assign unit from queue')}
                </Link>
              </div>
            )}
          </Card>

          {/* Record Administrative Decision */}
          <Card title={t('تحديث الحالة وتوجيه البلاغ', 'Update Incident Status')}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('الحالة الجديدة:', 'New Status:')}
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
                >
                  <option value="">{t('-- اختر الحالة --', '-- Select Status --')}</option>
                  <option value="pending_review">{t('قيد المراجعة', 'Pending Review')}</option>
                  <option value="assigned">{t('تم التعيين', 'Assigned')}</option>
                  <option value="en_route">{t('في الطريق للموقع (En Route)', 'En Route')}</option>
                  <option value="arrived">{t('وصل للموقع (Arrived)', 'Arrived')}</option>
                  <option value="in_progress">
                    {t('جاري التعامل (In Progress)', 'In Progress')}
                  </option>
                  <option value="completed">{t('اكتمل البلاغ (Completed)', 'Completed')}</option>
                  <option value="cancelled">{t('إلغاء البلاغ (Cancelled)', 'Cancelled')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('الملاحظات والتعليل العملياتي:', 'Operational Notes:')}
                </label>
                <textarea
                  rows={3}
                  value={transitionNotes}
                  onChange={(e) => setTransitionNotes(e.target.value)}
                  placeholder={t(
                    'أدخل ملخص الإجراء أو سبب الانتقال...',
                    'Enter transition justification...',
                  )}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-[#006699]"
                />
              </div>

              <Button
                variant="primary"
                className="w-full"
                disabled={!newStatus || statusMutation.isLoading}
                onClick={() => statusMutation.mutate()}
              >
                {statusMutation.isLoading
                  ? t('جاري الحفظ...', 'Updating...')
                  : t('تسجيل القرار والتوثيق', 'Commit State Transition')}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
