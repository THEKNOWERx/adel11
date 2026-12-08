'use client';

import React from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient } from '../../services/adminApiClient';

export default function OrganizationsPage() {
  const { t } = useLanguage();

  const {
    data: organizations,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['organizations-list'],
    queryFn: () => adminApiClient.getOrganizations(),
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('إدارة المنظمات والجهات الشريكة', 'Organizations & Sector Partners')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'الجهات الصحية والإسعافية المعتمدة في المملكة وعزل البيانات متعدد المؤسسات (Multi-Tenancy)',
              'Accredited healthcare and emergency entities with strict multi-tenant boundary isolation',
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="secondary" onClick={() => refetch()}>
            🔄 {t('تحديث المؤسسات', 'Refresh')}
          </Button>
        </div>
      </div>

      {/* Tenancy & Security Note */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-sm flex items-start gap-3">
        <span className="text-xl">🏢</span>
        <div>
          <h4 className="font-bold">
            {t(
              'عزل البيانات المؤسسية (Data Isolation Architecture)',
              'Multi-Tenant Isolation Guarantee',
            )}
          </h4>
          <p className="text-xs text-blue-700 mt-1">
            {t(
              'وفقاً للسياسة الوطنية وسياسة الخصوصية الأردنية، لا يمكن لأي منظومة أو مشغل خارجي الاطلاع على مسارات الفرق أو سجلات المرضى خارج النطاق التنظيمي المصرح به.',
              'Pursuant to national health guidelines and PDPL data isolation rules, organizational operations and telemetry are scoped strictly to authorized organizational boundaries.',
            )}
          </p>
        </div>
      </div>

      {/* Organizations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-2 p-12 text-center text-slate-400">
            {t('جاري جلب المنظمات المسجلة...', 'Loading partner organizations...')}
          </div>
        ) : (
          organizations?.map((org) => (
            <Card key={org.id} className="relative overflow-hidden border-t-4 border-t-[#006699]">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono font-bold text-slate-400">{org.code}</span>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                    {t(org.nameAr, org.nameEn)}
                  </h3>
                </div>
                <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {org.type}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <span className="text-slate-400 block">
                    {t('خط العمليات / التحويلة:', 'Dispatch Line:')}
                  </span>
                  <span className="font-mono font-bold text-slate-800">{org.dispatchPhone}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    {t('خط الطوارئ الساخن:', 'Emergency Hotline:')}
                  </span>
                  <span className="font-mono font-bold text-red-600">{org.emergencyHotline}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    {t('البريد الرسمي:', 'Official Email:')}
                  </span>
                  <span className="font-mono text-slate-700">{org.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    {t('حالة الربط والترخيص:', 'Integration State:')}
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {t('مرخص ومتصل بـ API', 'Certified & Integrated')}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                <span className="text-slate-500 font-medium">
                  {t('المعرف المؤسسي:', 'Tenant ID:')}{' '}
                  <code className="font-mono text-slate-700">{org.id}</code>
                </span>
                <button
                  onClick={() =>
                    alert(
                      `بيانات المؤسسة: ${t(org.nameAr, org.nameEn)}\nالرمز: ${org.code}\nالترخيص ساري المفعول حتى 2027.`,
                    )
                  }
                  className="text-[#006699] font-bold hover:underline"
                >
                  {t('إدارة الربط والصلاحيات ←', 'Manage Integration →')}
                </button>
              </div>
            </Card>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}
