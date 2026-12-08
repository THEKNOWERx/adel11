'use client';

import React from 'react';
import { ConsoleHeader } from '../../components/layout/ConsoleHeader';

const RBAC_ROLES = [
  {
    role: 'المواطن / الزائر (Citizen/Visitor)',
    access: 'إرسال استغاثة SOS، استعراض بيانات الحادث الخاص به فقط، وتتبع الإسعاف في الوقت الفعلي.',
    locationScope: 'مشاركة الإحداثيات حصراً أثناء البلاغ النشط، وتتوقف فور إغلاق الحالة.',
    retention: 'حذف الموقع الدقيق بعد 30 يوماً والاحتفاظ بالمحافظة لأغراض الإحصاء الوطني.',
  },
  {
    role: 'المستجيب الأول المتطوع (First Responder)',
    access: 'تلقي إشعارات الحوادث القريبة ضمن النطاق الجغرافي فقط، والملاحظات الطبية الضرورية.',
    locationScope: 'إرسال موقعه للعمليات أثناء المهمة المقبولة فقط لتقدير زمن الوصول (ETA).',
    retention: 'تاريخ المهمات والتقييمات الميدانية محتفظ به لحساب نقاط التقدير.',
  },
  {
    role: 'مأمور وموجّه العمليات (Dispatcher)',
    access: 'صلاحية كاملة لإدارة البلاغات ضمن اختصاص المحافظة، توجيه الدوريات، وتعديل الفرز.',
    locationScope: 'مراقبة حية للمركبات والمستجيبين النشطين على الخريطة الوطنية التفاعلية.',
    retention: 'تسجيل غير قابل للتعديل لكافة الإجراءات والأوامر الصادرة مع الطابع الزمني.',
  },
  {
    role: 'مدقق الجودة والامتثال (Auditor)',
    access: 'سجلات مجهولة الهوية ومحجوبة البيانات الشخصية (Anonymized) لضمان جودة الرعاية.',
    locationScope: 'لا يوجد وصول لأي تتبع جغرافي مباشر على الإطلاق.',
    retention: 'تقارير الأداء السريري والزمني الشاملة.',
  },
];

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col font-sans" dir="rtl">
      <ConsoleHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🛡️</span>
              <span className="text-xs font-mono text-[#00E5FF] uppercase tracking-wider">
                منظومة الأمان والسيادة الرقمية (Security & Privacy Architecture)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              الامتثال لقانون حماية البيانات الشخصية الأردني (2023)
            </h1>
          </div>

          <div className="px-3.5 py-1.5 rounded-full bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-xs font-mono text-[#00E5FF]">
            تشفير سيادي AES-256 · مواءمة معايير وزارة الاقتصاد الرقمي ●
          </div>
        </div>

        {/* 3 Core Security Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5 shadow-xl">
            <span className="text-2xl block mb-2">📍</span>
            <h3 className="text-base font-bold text-white">
              المشاركة المؤقتة للموقع (Ephemeral GPS)
            </h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              تتم مشاركة موقع المتصل الجغرافي حصراً أثناء البلاغ النشط، ويتم إيقاف صلاحية التتبع فور
              إغلاق البلاغ أو إلغائه بصورة آلية.
            </p>
          </div>

          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5 shadow-xl">
            <span className="text-2xl block mb-2">🔐</span>
            <h3 className="text-base font-bold text-white">تشفير سيادي في النقل والتخزين</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              تشفير البيانات الحساسة عبر خوارزمية AES-256، مع استخدام بروتوكول TLS 1.3 لكافة
              الاتصالات والـ API بين المستجيبين وغرف العمليات.
            </p>
          </div>

          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5 shadow-xl">
            <span className="text-2xl block mb-2">📜</span>
            <h3 className="text-base font-bold text-white">سجل تدقيق حصين (Tamper-Resistant)</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              كل إجراء، تغيير في تصنيف الخطورة، وتوجيه لوحدة إسعاف يتم توثيقه في سجل غير قابل للحذف
              أو التعديل مع هوية المأمور والطابع الزمني.
            </p>
          </div>
        </div>

        {/* RBAC Table */}
        <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center justify-between">
            <span>مصفوفة التحكم بالوصول المبنية على الأدوار (RBAC Matrix)</span>
            <span className="text-xs font-mono text-[#00E5FF]">Least Privilege Policy</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="p-3">الدور والصفة</th>
                  <th className="p-3">نطاق الصلاحيات والبيانات المتاحة</th>
                  <th className="p-3">سياسة التتبع الجغرافي (GPS)</th>
                  <th className="p-3">فترة الاحتفاظ بالبيانات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {RBAC_ROLES.map((r, i) => (
                  <tr key={i} className="hover:bg-[#1E293B]/40 transition">
                    <td className="p-3 font-bold text-white">{r.role}</td>
                    <td className="p-3 text-slate-300 leading-relaxed">{r.access}</td>
                    <td className="p-3 text-[#00E5FF] leading-relaxed">{r.locationScope}</td>
                    <td className="p-3 text-slate-400 font-mono leading-relaxed">{r.retention}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
