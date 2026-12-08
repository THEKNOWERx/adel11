'use client';

import React, { useState } from 'react';
import { ConsoleHeader } from '../../components/layout/ConsoleHeader';

const RESPONDERS = [
  {
    id: 'RES-01',
    name: 'عمر الزعبي',
    role: 'مسعف متقدم',
    org: 'مستشفى الجامعة الأردنية',
    gov: 'عمّان',
    verified: true,
    responses: 48,
    rating: 4.9,
  },
  {
    id: 'RES-02',
    name: 'د. ليث الحمدان',
    role: 'طبيب طوارئ',
    org: 'مدينة الحسين الطبية',
    gov: 'عمّان',
    verified: true,
    responses: 62,
    rating: 5.0,
  },
  {
    id: 'RES-03',
    name: 'مها الرواشدة',
    role: 'ممرضة عناية حثيثة',
    org: 'مستشفى الكرك الحكومي',
    gov: 'الكرك',
    verified: true,
    responses: 31,
    rating: 4.8,
  },
  {
    id: 'RES-04',
    name: 'أحمد الخلايلة',
    role: 'مسعف طوارئ',
    org: 'مستشفى الزرقاء الحكومي',
    gov: 'الزرقاء',
    verified: true,
    responses: 27,
    rating: 4.9,
  },
  {
    id: 'RES-05',
    name: 'د. سارة البطاينة',
    role: 'طبيبة عامة',
    org: 'مستشفى الملك المؤسس',
    gov: 'إربد',
    verified: true,
    responses: 39,
    rating: 4.9,
  },
  {
    id: 'RES-06',
    name: 'محمد الكباريتي',
    role: 'منقذ وغواص طوارئ',
    org: 'سلطة إقليم العقبة',
    gov: 'العقبة',
    verified: true,
    responses: 19,
    rating: 5.0,
  },
  {
    id: 'RES-07',
    name: 'يوسف العبادي',
    role: 'مسعف أول',
    org: 'مستشفى السلط الجديد',
    gov: 'البلقاء',
    verified: true,
    responses: 44,
    rating: 4.7,
  },
  {
    id: 'RES-08',
    name: 'طارق الزيود',
    role: 'فني تخدير وإنعاش',
    org: 'مستشفى المفرق الحكومي',
    gov: 'المفرق',
    verified: true,
    responses: 22,
    rating: 4.8,
  },
];

export default function NetworkPage() {
  const [filterGov, setFilterGov] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filtered = RESPONDERS.filter((r) => {
    const matchGov = filterGov === 'all' || r.gov === filterGov;
    const matchSearch =
      r.name.includes(searchTerm) || r.role.includes(searchTerm) || r.org.includes(searchTerm);
    return matchGov && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col font-sans" dir="rtl">
      <ConsoleHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🏥</span>
              <span className="text-xs font-mono text-[#10B981] uppercase tracking-wider">
                الشبكة الوطنية للمستجيبين المرخصين (National First Responders Network)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              أطباء ومسعفون وممرضون متطوعون لإنقاذ الأرواح
            </h1>
          </div>

          <div className="px-3.5 py-1.5 rounded-full bg-[#10B981]/10 border border-[#10B981]/30 text-xs font-mono text-[#10B981]">
            24 مستجيباً معتمداً برخص مزاولة نقابية نشطة ●
          </div>
        </div>

        {/* 4 Professional Category Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-4">
            <span className="text-xs text-slate-400">أطباء واستشاريون</span>
            <p className="text-2xl font-extrabold font-mono text-white mt-1">6</p>
          </div>
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-4">
            <span className="text-xs text-slate-400">مسعفو طوارئ معتمدون</span>
            <p className="text-2xl font-extrabold font-mono text-[#00E5FF] mt-1">8</p>
          </div>
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-4">
            <span className="text-xs text-slate-400">تمريض عناية حثيثة</span>
            <p className="text-2xl font-extrabold font-mono text-[#10B981] mt-1">7</p>
          </div>
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-4">
            <span className="text-xs text-slate-400">منقذون وكوادر إنقاذ</span>
            <p className="text-2xl font-extrabold font-mono text-amber-400 mt-1">3</p>
          </div>
        </div>

        {/* 5-Stage Verification Pipeline Banner */}
        <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span>🛡️ مسار الاعتماد والتوثيق الرسمي (5 مراحل صارمة)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-[#080D1A] border border-[#1E293B]">
              <span className="text-slate-400 block mb-1">المرحلة 1:</span>
              <p className="font-bold text-white">التحقق من الهوية (سند)</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#080D1A] border border-[#1E293B]">
              <span className="text-slate-400 block mb-1">المرحلة 2:</span>
              <p className="font-bold text-white">ترخيص مزاولة المهنة</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#080D1A] border border-[#1E293B]">
              <span className="text-slate-400 block mb-1">المرحلة 3:</span>
              <p className="font-bold text-white">إثبات جهة العمل الطبية</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#080D1A] border border-[#1E293B]">
              <span className="text-slate-400 block mb-1">المرحلة 4:</span>
              <p className="font-bold text-white">شهادات الإنعاش (BLS/ACLS)</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#080D1A] border border-[#10B981]/50 text-emerald-400">
              <span className="text-emerald-500 block mb-1">المرحلة 5:</span>
              <p className="font-bold">مستجيب أول معتمد ✓</p>
            </div>
          </div>
        </div>

        {/* Responders Table & Filters */}
        <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالاسم، التخصص، أو المستشفى..."
              className="bg-[#080D1A] border border-[#1E293B] rounded-xl px-4 py-2 text-xs text-white w-full sm:w-72 focus:outline-none focus:border-[#10B981]"
            />

            <select
              value={filterGov}
              onChange={(e) => setFilterGov(e.target.value)}
              className="bg-[#080D1A] border border-[#1E293B] rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none"
            >
              <option value="all">كافة المحافظات</option>
              <option value="عمّان">عمّان</option>
              <option value="الزرقاء">الزرقاء</option>
              <option value="إربد">إربد</option>
              <option value="الكرك">الكرك</option>
              <option value="العقبة">العقبة</option>
              <option value="البلقاء">البلقاء</option>
              <option value="المفرق">المفرق</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="p-3">المستجيب</th>
                  <th className="p-3">المسمى والتخصص</th>
                  <th className="p-3">جهة العمل</th>
                  <th className="p-3">المحافظة</th>
                  <th className="p-3">الاستجابات المكتملة</th>
                  <th className="p-3">تقييم الجودة</th>
                  <th className="p-3">حالة الاعتماد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-[#1E293B]/40 transition">
                    <td className="p-3 font-bold text-white flex items-center gap-2">
                      <span>🩺</span> {r.name}
                    </td>
                    <td className="p-3 text-slate-300">{r.role}</td>
                    <td className="p-3 text-slate-400">{r.org}</td>
                    <td className="p-3 font-mono text-white">{r.gov}</td>
                    <td className="p-3 font-mono text-[#00E5FF] font-bold">{r.responses} حالة</td>
                    <td className="p-3 font-mono text-amber-400 font-bold">★ {r.rating}</td>
                    <td className="p-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40">
                        ✓ معتمد رسمياً
                      </span>
                    </td>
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
