'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge, EsiBadge } from '../../components/ui/Badge';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery, useMutation } from '../../hooks/useQuery';
import { adminApiClient, DashboardIncident } from '../../services/adminApiClient';

export default function IncidentsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [governorateFilter, setGovernorateFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Assign Modal state
  const [assignModalIncident, setAssignModalIncident] = useState<DashboardIncident | null>(null);
  const [selectedResponderId, setSelectedResponderId] = useState<string>('');
  const [assignmentNotes, setAssignmentNotes] = useState<string>('');

  // Triage Review Modal state
  const [reviewModalIncident, setReviewModalIncident] = useState<DashboardIncident | null>(null);
  const [triageDecision, setTriageDecision] = useState<'approved' | 'rejected'>('approved');
  const [triageNotes, setTriageNotes] = useState<string>('');

  // Fetch Incidents
  const {
    data: incidents,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [
      'incidents-list',
      statusFilter,
      categoryFilter,
      governorateFilter,
      user?.organizationId,
    ],
    queryFn: () =>
      adminApiClient.getIncidents({
        status: statusFilter,
        category: categoryFilter,
        governorate: governorateFilter,
        search: searchQuery,
      }),
    refetchInterval: 10000,
  });

  // Fetch Responders for assignment modal
  const { data: responders } = useQuery({
    queryKey: ['responders-for-assignment', user?.organizationId],
    queryFn: () => adminApiClient.getResponders(),
  });

  // Assign Mutation
  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!assignModalIncident || !selectedResponderId) return;
      const responder = responders?.find((r) => r.id === selectedResponderId);
      return adminApiClient.assignIncident(
        assignModalIncident.id,
        selectedResponderId,
        responder?.fullName || 'المستجيب الميداني',
      );
    },
    onSuccess: () => {
      setAssignModalIncident(null);
      setSelectedResponderId('');
      setAssignmentNotes('');
      refetch();
    },
  });

  // Triage Mutation
  const triageMutation = useMutation({
    mutationFn: async () => {
      if (!reviewModalIncident) return;
      const newStatus = triageDecision === 'approved' ? 'pending_review' : 'rejected';
      return adminApiClient.updateIncidentStatus(
        reviewModalIncident.id,
        newStatus,
        triageNotes || 'قرار تقييم غرفة العمليات',
      );
    },
    onSuccess: () => {
      setReviewModalIncident(null);
      setTriageNotes('');
      refetch();
    },
  });

  const filteredIncidents = (incidents || []).filter((inc) => {
    if (searchQuery.trim() === '') return true;
    const q = searchQuery.toLowerCase();
    return (
      inc.id.toLowerCase().includes(q) ||
      inc.address.toLowerCase().includes(q) ||
      inc.description.toLowerCase().includes(q) ||
      inc.categoryAr.toLowerCase().includes(q) ||
      inc.categoryEn.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('إدارة بلاغات وحوادث الطوارئ', 'Emergency Incidents Management')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'متابعة البلاغات الواردة، فرز الحالات، والتوجيه الميداني لوحدات الإسعاف المعتمدة',
              'Triage incoming emergency calls, assign responders, and monitor lifecycle progression',
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="secondary" onClick={() => refetch()}>
            🔄 {t('تحديث البيانات', 'Refresh')}
          </Button>
          <Link
            href="/map"
            className="inline-flex items-center px-4 py-2 bg-[#006699] text-white text-sm font-medium rounded-lg hover:bg-[#005580] transition shadow-sm"
          >
            🗺️ {t('عرض على الخريطة', 'Map View')}
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('البحث بالنص أو الرقم', 'Search Incident / Address')}
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'ابحث برقم البلاغ أو العنوان...',
                'Search by ID, location, details...',
              )}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#006699] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('تصفية حسب الحالة', 'Filter Status')}
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699] focus:outline-none"
            >
              <option value="all">{t('جميع الحالات', 'All Statuses')}</option>
              <option value="submitted">{t('مُقدم حديثاً', 'Submitted')}</option>
              <option value="pending_review">{t('قيد المراجعة', 'Pending Review')}</option>
              <option value="assigned">{t('تم التعيين', 'Assigned')}</option>
              <option value="en_route">{t('في الطريق', 'En Route')}</option>
              <option value="arrived">{t('وصل الموقع', 'Arrived')}</option>
              <option value="in_progress">{t('جاري التعامل', 'In Progress')}</option>
              <option value="completed">{t('مكتمل', 'Completed')}</option>
              <option value="rejected">{t('مرفوض', 'Rejected')}</option>
              <option value="cancelled">{t('ملغي', 'Cancelled')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('تصنيف الطوارئ الطبية', 'Medical Category')}
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699] focus:outline-none"
            >
              <option value="all">{t('جميع التصنيفات', 'All Categories')}</option>
              <option value="cardiac">{t('قلبية وحرجة', 'Cardiac')}</option>
              <option value="respiratory">{t('تنفسية واختناق', 'Respiratory')}</option>
              <option value="trauma">{t('حوادث وإصابات', 'Trauma / Road')}</option>
              <option value="pediatric">{t('أطفال', 'Pediatric')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('المحافظة', 'Governorate')}
            </label>
            <select
              value={governorateFilter}
              onChange={(e) => setGovernorateFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699] focus:outline-none"
            >
              <option value="all">{t('كافة المحافظات', 'All Governorates')}</option>
              <option value="العاصمة (عمان)">{t('العاصمة (عمان)', 'Amman')}</option>
              <option value="الزرقاء">{t('الزرقاء', 'Zarqa')}</option>
              <option value="إربد">{t('إربد', 'Irbid')}</option>
              <option value="البلقاء">{t('البلقاء', 'Balqa')}</option>
              <option value="العقبة">{t('العقبة', 'Aqaba')}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Incidents Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('رقم البلاغ', 'Incident ID')}</th>
                <th className="px-4 py-3">{t('الوقت', 'Reported At')}</th>
                <th className="px-4 py-3">{t('التصنيف والخطورة', 'Category & Severity')}</th>
                <th className="px-4 py-3">{t('الموقع الجغرافي', 'Coordinates / Address')}</th>
                <th className="px-4 py-3">{t('الحالة', 'Status')}</th>
                <th className="px-4 py-3">{t('المستجيب المعين', 'Assigned Unit')}</th>
                <th className="px-4 py-3 text-center">{t('الإجراءات والقرارات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    {t('جاري تحميل سجل البلاغات...', 'Loading incidents registry...')}
                  </td>
                </tr>
              ) : filteredIncidents.length > 0 ? (
                filteredIncidents.map((incident) => (
                  <tr key={incident.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      <Link
                        href={`/incidents/${incident.id}`}
                        className="text-[#006699] hover:underline"
                      >
                        {incident.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(incident.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">
                        {t(incident.categoryAr, incident.categoryEn)}
                      </div>
                      <div className="mt-1">
                        <EsiBadge level={incident.severityLevel} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div className="text-sm font-medium">{incident.address}</div>
                      <div className="text-xs text-slate-400 font-mono">
                        {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)} (±
                        {incident.locationAccuracy}m)
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={incident.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {incident.assignedResponderName ? (
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="font-medium text-slate-800">
                            {incident.assignedResponderName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-amber-600 font-medium">
                          {t('في انتظار التعيين', 'Awaiting Crew')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {/* Quick Assign Button */}
                        {['submitted', 'pending_review'].includes(incident.status) && (
                          <button
                            onClick={() => {
                              setAssignModalIncident(incident);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-[#006699] text-white rounded hover:bg-[#005580] transition"
                          >
                            {t('تعيين مسعف', 'Assign')}
                          </button>
                        )}

                        {/* Quick Triage Review Button */}
                        {incident.status === 'submitted' && (
                          <button
                            onClick={() => {
                              setReviewModalIncident(incident);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-amber-500 text-white rounded hover:bg-amber-600 transition"
                          >
                            {t('فرز', 'Triage')}
                          </button>
                        )}

                        <Link
                          href={`/incidents/${incident.id}`}
                          className="px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-700 rounded hover:bg-slate-200 transition"
                        >
                          {t('تفاصيل', 'View')}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    {t(
                      'لا توجد بلاغات تطابق معايير التصفية المحددة',
                      'No incidents match filter criteria',
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Assign Responder Modal */}
      <Modal
        isOpen={Boolean(assignModalIncident)}
        onClose={() => setAssignModalIncident(null)}
        title={t(
          `تعيين فرقة إسعافية للبلاغ ${assignModalIncident?.id}`,
          `Assign Responder to Incident ${assignModalIncident?.id}`,
        )}
      >
        <div className="space-y-4">
          <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1 text-slate-600">
            <div>
              <span className="font-bold">{t('العنوان:', 'Address:')}</span>{' '}
              {assignModalIncident?.address}
            </div>
            <div>
              <span className="font-bold">{t('التصنيف:', 'Category:')}</span>{' '}
              {assignModalIncident &&
                t(assignModalIncident.categoryAr, assignModalIncident.categoryEn)}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('اختر المستجيب الميداني المصرح:', 'Select Authorized Active Responder:')}
            </label>
            <select
              value={selectedResponderId}
              onChange={(e) => setSelectedResponderId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="">
                {t('-- اختر مستجيباً في نوبة عمل نشطة --', '-- Select Active Duty Responder --')}
              </option>
              {responders
                ?.filter((r) => r.isVerified)
                .map((resp) => (
                  <option key={resp.id} value={resp.id}>
                    {resp.fullName} ({resp.organizationName}) - {resp.dutyStatus}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(
                'ملاحظات التوجيه والتعليمات الميدانية:',
                'Dispatch Instructions / Tactical Notes:',
              )}
            </label>
            <textarea
              rows={3}
              value={assignmentNotes}
              onChange={(e) => setAssignmentNotes(e.target.value)}
              placeholder={t(
                'أدخل توجيهات خاصة بالوصول أو حالة المريض...',
                'Enter special access or condition notes...',
              )}
              className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-[#006699]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAssignModalIncident(null)}>
              {t('إلغاء', 'Cancel')}
            </Button>
            <Button
              variant="primary"
              disabled={!selectedResponderId || assignMutation.isLoading}
              onClick={() => assignMutation.mutate()}
            >
              {assignMutation.isLoading
                ? t('جاري التعيين...', 'Assigning...')
                : t('تأكيد التعيين والتوجيه', 'Confirm Assignment')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Triage Decision Modal */}
      <Modal
        isOpen={Boolean(reviewModalIncident)}
        onClose={() => setReviewModalIncident(null)}
        title={t(
          `قرار الفرز والمراجعة للبلاغ ${reviewModalIncident?.id}`,
          `Triage & Clinical Review for Incident ${reviewModalIncident?.id}`,
        )}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('قرار الفرز:', 'Triage Decision:')}
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="triage"
                  value="approved"
                  checked={triageDecision === 'approved'}
                  onChange={() => setTriageDecision('approved')}
                  className="text-[#006699]"
                />
                <span>{t('قبول وإحالة للمستجيبين', 'Approve & Queue for Dispatch')}</span>
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="triage"
                  value="rejected"
                  checked={triageDecision === 'rejected'}
                  onChange={() => setTriageDecision('rejected')}
                  className="text-red-600"
                />
                <span>{t('رفض البلاغ (غير طارئ / وهمي)', 'Reject (Non-emergency / False)')}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('ملاحظات القرار والتعليل الطبي:', 'Clinical Justification & Notes:')}
            </label>
            <textarea
              rows={3}
              value={triageNotes}
              onChange={(e) => setTriageNotes(e.target.value)}
              placeholder={t(
                'دون أسباب القرار أو التوجيهات الطبية الإضافية...',
                'Record reason or clinical protocol guidance...',
              )}
              className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-[#006699]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setReviewModalIncident(null)}>
              {t('إلغاء', 'Cancel')}
            </Button>
            <Button
              variant={triageDecision === 'approved' ? 'primary' : 'danger'}
              disabled={triageMutation.isLoading}
              onClick={() => triageMutation.mutate()}
            >
              {triageMutation.isLoading
                ? t('جاري الحفظ...', 'Saving...')
                : t('اعتماد القرار', 'Commit Decision')}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
