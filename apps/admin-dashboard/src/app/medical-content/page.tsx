'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation } from '../../hooks/useQuery';
import { adminApiClient, DashboardArticle } from '../../services/adminApiClient';

export default function MedicalContentPage() {
  const { t } = useLanguage();

  const [selectedArticle, setSelectedArticle] = useState<DashboardArticle | null>(null);
  const [reviewAction, setReviewAction] = useState<'approved' | 'rejected'>('approved');
  const [reviewNotes, setReviewNotes] = useState<string>('');

  const {
    data: articles,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['medical-content-list'],
    queryFn: () => adminApiClient.getMedicalArticles(),
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!selectedArticle) return;
      return adminApiClient.reviewArticle(selectedArticle.id, reviewAction, reviewNotes);
    },
    onSuccess: () => {
      setSelectedArticle(null);
      setReviewNotes('');
      refetch();
    },
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('حوكمة المحتوى الطبي والإسعافات الأولية', 'Clinical Content Governance')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'مراجعة الأدلة الإرشادية السريرية، تدقيق المراجع الطبية المعتمدة، وضمان عدم نشر أي محتوى غير مجاز',
              'Clinical review workflows, accredited physician sign-offs, and expiration tracking',
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="secondary" onClick={() => refetch()}>
            🔄 {t('تحديث المقالات', 'Refresh')}
          </Button>
        </div>
      </div>

      {/* Critical Medical Safety Banner */}
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-900 text-sm flex items-start gap-3">
        <span className="text-2xl">🩺</span>
        <div>
          <h4 className="font-bold">
            {t('معايير السلامة السريرية الصارمة', 'Strict Clinical Safety Mandate')}
          </h4>
          <p className="text-xs text-red-700 mt-1">
            {t(
              'يحظر نشر أو تعديل أي بروتوكول إسعافي دون توقيع وموافقة صريحة من طبيب طوارئ مسجل في نقابة الأطباء الأردنية. لا تقدم المنظومة جرعات دوائية أو تشخيصات آلية بديلاً عن التدخل الطبي المباشر.',
              'No clinical protocol or first aid guideline may be published without explicit sign-off from a licensed Jordanian emergency physician. MED-RESCUE never generates autonomous diagnoses or drug dosages.',
            )}
          </p>
        </div>
      </div>

      {/* Articles Table */}
      <Card title={t('أدلة الإسعافات الأولية المسجلة', 'First Aid Clinical Guidelines Registry')}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('الدليل الطبي', 'Guideline Title')}</th>
                <th className="px-4 py-3">{t('التصنيف', 'Category')}</th>
                <th className="px-4 py-3">{t('الإصدار', 'Version')}</th>
                <th className="px-4 py-3">{t('الطبيب المراجع', 'Medical Reviewer')}</th>
                <th className="px-4 py-3">{t('تاريخ المراجعة', 'Review Date')}</th>
                <th className="px-4 py-3">{t('الحالة السريرية', 'Clinical Status')}</th>
                <th className="px-4 py-3 text-center">{t('الإجراء', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t('جاري تحميل المحتوى الطبي...', 'Loading clinical guidelines...')}
                  </td>
                </tr>
              ) : (
                articles?.map((article) => {
                  const isExpired = article.reviewStatus === 'expired';
                  const isApproved = article.reviewStatus === 'approved';

                  return (
                    <tr key={article.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">
                          {t(article.titleAr, article.titleEn)}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">{article.id}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-xs font-medium">
                          {article.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        v{article.version}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{article.reviewerName}</div>
                        <div className="text-xs text-slate-400 font-mono">
                          {article.reviewerCredentials}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 font-mono">
                        {article.lastReviewDate}
                      </td>
                      <td className="px-4 py-3">
                        {isApproved ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">
                            ✓ {t('معتمد ومنشور', 'Approved')}
                          </span>
                        ) : isExpired ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800">
                            ⚠️ {t('منتهي المراجعة (محجوب)', 'Expired / Hidden')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">
                            ⏳ {t('قيد التدقيق الطبي', 'Under Review')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => setSelectedArticle(article)}
                          className="px-2.5 py-1 text-xs font-semibold bg-[#006699] text-white rounded hover:bg-[#005580] transition"
                        >
                          {t('مراجعة وتدقيق', 'Review')}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(selectedArticle)}
        onClose={() => setSelectedArticle(null)}
        title={t(
          `المراجعة السريرية: ${selectedArticle && t(selectedArticle.titleAr, selectedArticle.titleEn)}`,
          `Clinical Sign-off: ${selectedArticle?.titleEn}`,
        )}
      >
        <div className="space-y-4">
          <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1 text-slate-600">
            <div>
              <span className="font-bold">{t('المراجع المعتمدة:', 'Cited References:')}</span>{' '}
              {selectedArticle?.references.join(', ')}
            </div>
            <div>
              <span className="font-bold">{t('المراجع الطبي الحالي:', 'Assigned Reviewer:')}</span>{' '}
              {selectedArticle?.reviewerName} ({selectedArticle?.reviewerCredentials})
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('القرار السريري:', 'Clinical Sign-off Decision:')}
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="clinicalDecision"
                  value="approved"
                  checked={reviewAction === 'approved'}
                  onChange={() => setReviewAction('approved')}
                  className="text-[#006699]"
                />
                <span>{t('اعتماد ونشر البروتوكول (Approved)', 'Approve & Publish')}</span>
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="clinicalDecision"
                  value="rejected"
                  checked={reviewAction === 'rejected'}
                  onChange={() => setReviewAction('rejected')}
                  className="text-red-600"
                />
                <span>{t('رفض أو إرجاع للتعديل (Rejected)', 'Reject / Request Edits')}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('ملاحظات التدقيق الطبي:', 'Medical Board Comments & Justification:')}
            </label>
            <textarea
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder={t(
                'أدخل ملاحظات التدقيق أو المراجع المحدثة...',
                'Enter medical evaluation comments...',
              )}
              className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-[#006699]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setSelectedArticle(null)}>
              {t('إلغاء', 'Cancel')}
            </Button>
            <Button
              variant={reviewAction === 'approved' ? 'primary' : 'danger'}
              disabled={reviewMutation.isLoading}
              onClick={() => reviewMutation.mutate()}
            >
              {reviewMutation.isLoading
                ? t('جاري الحفظ...', 'Saving...')
                : t('تثبيت القرار الطبي', 'Commit Sign-off')}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
