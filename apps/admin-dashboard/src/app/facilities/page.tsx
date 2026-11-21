'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '../../hooks/useQuery';
import { adminApiClient, DashboardFacility } from '../../services/adminApiClient';

export default function FacilitiesPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [govFilter, setGovFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const {
    data: facilities,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['facilities-list', typeFilter, govFilter],
    queryFn: () => adminApiClient.getFacilities({ type: typeFilter, governorate: govFilter }),
  });

  const filtered = (facilities || []).filter((f) => {
    if (searchQuery.trim() === '') return true;
    const q = searchQuery.toLowerCase();
    return (
      f.nameAr.toLowerCase().includes(q) ||
      f.nameEn.toLowerCase().includes(q) ||
      f.address.toLowerCase().includes(q) ||
      f.phone.includes(q)
    );
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('دليل المنشآت الطبية وأقسام الطوارئ', 'Healthcare Facilities Directory')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'المستشفيات، مراكز الطوارئ، ومحطات الإسعاف المعتمدة في كافة محافظات الأردن',
              'Verified hospitals, emergency departments, trauma centers, and clinics in Jordan'
            )}
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Link
            href="/map"
            className="inline-flex items-center px-4 py-2 bg-[#006699] text-white text-sm font-medium rounded-lg hover:bg-[#005580] transition shadow-sm"
          >
            🗺️ {t('عرض المنشآت على الخريطة', 'Facilities Map')}
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('البحث بالاسم أو العنوان', 'Search Facility')}
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('ابحث باسم المستشفى أو المركز...', 'Search by hospital name or address...')}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#006699]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('نوع المنشأة', 'Facility Category')}
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="all">{t('كافة الأنواع', 'All Types')}</option>
              <option value="hospital">{t('مستشفى عام / تحويلي', 'Hospital')}</option>
              <option value="er_center">{t('مركز طوارئ وإسعاف', 'ER Center')}</option>
              <option value="clinic">{t('مركز صحي شامل', 'Comprehensive Clinic')}</option>
              <option value="pharmacy">{t('صيدلية مناوبة', 'Emergency Pharmacy')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('المحافظة', 'Governorate')}
            </label>
            <select
              value={govFilter}
              onChange={(e) => setGovFilter(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-[#006699]"
            >
              <option value="all">{t('كافة المحافظات', 'All Governorates')}</option>
              <option value="العاصمة">{t('العاصمة (عمان)', 'Amman')}</option>
              <option value="الزرقاء">{t('الزرقاء', 'Zarqa')}</option>
              <option value="إربد">{t('إربد', 'Irbid')}</option>
              <option value="البلقاء">{t('البلقاء', 'Balqa')}</option>
              <option value="العقبة">{t('العقبة', 'Aqaba')}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Facilities Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t('المنشأة الصحية', 'Healthcare Facility')}</th>
                <th className="px-4 py-3">{t('المحافظة', 'Governorate')}</th>
                <th className="px-4 py-3">{t('الهاتف والطوارئ', 'Contact & Hotline')}</th>
                <th className="px-4 py-3">{t('قسم الطوارئ ER', 'ER Department')}</th>
                <th className="px-4 py-3">{t('ساعات العمل', 'Operating Hours')}</th>
                <th className="px-4 py-3">{t('حالة التدقيق', 'Verification')}</th>
                <th className="px-4 py-3 text-center">{t('الإجراء', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t('جاري تحميل المنشآت الطبية...', 'Loading facilities registry...')}
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((facility) => (
                  <tr key={facility.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{t(facility.nameAr, facility.nameEn)}</div>
                      <div className="text-xs text-slate-500">{facility.address}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{facility.governorate}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">{facility.phone}</td>
                    <td className="px-4 py-3">
                      {facility.hasEmergencyDept ? (
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {t('متاح 24/7', 'Available 24/7')}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">{t('غير متوفر', 'No ER')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{facility.operatingHours}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        ✓ {t('موثق رسمياً', 'Verified')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <a
                        href={`https://www.google.com/maps?q=${facility.latitude},${facility.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#006699] font-semibold hover:underline"
                      >
                        {t('الموقع الجغرافي ↗', 'GPS Map ↗')}
                      </a>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {t('لا توجد منشآت تطابق معايير التصفية', 'No facilities found')}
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
