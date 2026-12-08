'use client';

import React, { useState } from 'react';
import { ConsoleHeader } from '../../components/layout/ConsoleHeader';

const ACTIVE_INCIDENTS = [
  {
    id: 'FR-2026-4815',
    category: 'طارئ قلبي',
    governorate: 'عمّان',
    location: 'الدوار الرابع — جبل عمّان',
    callerDescription: 'رجل في الستين سقط فجأة ويشكو من ألم شديد في الصدر وضيق تنفس',
    severity: 'CRITICAL',
    timeAgo: 'منذ دقيقة',
    officialAmbulance: 'دورية إسعاف عمّان-4 (تحركت)',
    volunteerResponder: 'عمر الزعبي (مسعف معتمد - بالمسار)',
  },
  {
    id: 'FR-2026-4814',
    category: 'حادث سير',
    governorate: 'الزرقاء',
    location: 'أوتوستراد الزرقاء قرب جسر البيبسي',
    callerDescription: 'اصطدام مركبتين مع إصابتين متوسطتين إحداهما كسر في الساق',
    severity: 'MODERATE',
    timeAgo: 'منذ 6 دقائق',
    officialAmbulance: 'دورية إسعاف الزرقاء-2',
    volunteerResponder: 'أحمد الخلايلة (ممرض طوارئ)',
  },
  {
    id: 'FR-2026-4812',
    category: 'صعوبة تنفس',
    governorate: 'إربد',
    location: 'شارع الجامعة — قرب مجمع الأغوار',
    callerDescription: 'أزمة ربو حادة لمريضة ثلاثينية مع انخفاض نسبة الأكسجين',
    severity: 'CRITICAL',
    timeAgo: 'منذ 11 دقيقة',
    officialAmbulance: 'دورية إسعاف إربد-1',
    volunteerResponder: 'د. سارة البطاينة (طبيبة مقيمة)',
  },
  {
    id: 'FR-2026-4809',
    category: 'سقوط وكسور',
    governorate: 'العقبة',
    location: 'المنطقة السكنية الثامنة',
    callerDescription: 'سقوط مسن من درج المنزل واشتباه كسر في مفصل الفخذ',
    severity: 'MODERATE',
    timeAgo: 'منذ 18 دقيقة',
    officialAmbulance: 'دورية إسعاف العقبة-3',
    volunteerResponder: 'محمد الكباريتي (مسعف متطوع)',
  },
];

const JORDAN_GOVERNORATES_HOSPITALS = [
  {
    gov: 'عمّان',
    hospital: 'مدينة الحسين الطبية (الملكة رانيا)',
    activeAmbulances: 8,
    status: 'طوارئ مستمرة',
  },
  {
    gov: 'الزرقاء',
    hospital: 'مستشفى الزرقاء الحكومي الجديد',
    activeAmbulances: 5,
    status: 'طوارئ مستمرة',
  },
  {
    gov: 'إربد',
    hospital: 'مستشفى الملك المؤسس عبدالله الجامعي',
    activeAmbulances: 6,
    status: 'طوارئ مستمرة',
  },
  { gov: 'البلقاء', hospital: 'مستشفى السلط الجديد', activeAmbulances: 3, status: 'طوارئ مستمرة' },
  { gov: 'مادبا', hospital: 'مستشفى النديم الحكومي', activeAmbulances: 2, status: 'طوارئ مستمرة' },
  { gov: 'المفرق', hospital: 'مستشفى المفرق الحكومي', activeAmbulances: 3, status: 'طوارئ مستمرة' },
  { gov: 'جرش', hospital: 'مستشفى جرش الحكومي', activeAmbulances: 2, status: 'طوارئ مستمرة' },
  { gov: 'عجلون', hospital: 'مستشفى الإيمان الحكومي', activeAmbulances: 2, status: 'طوارئ مستمرة' },
  { gov: 'الكرك', hospital: 'مستشفى الكرك الحكومي', activeAmbulances: 3, status: 'طوارئ مستمرة' },
  {
    gov: 'الطفيلة',
    hospital: 'مستشفى الطفيلة الحكومي الجديد',
    activeAmbulances: 2,
    status: 'طوارئ مستمرة',
  },
  { gov: 'معان', hospital: 'مستشفى معان الحكومي', activeAmbulances: 2, status: 'طوارئ مستمرة' },
  {
    gov: 'العقبة',
    hospital: 'مستشفى الأمير هاشم بن عبدالله العسكري',
    activeAmbulances: 4,
    status: 'طوارئ مستمرة',
  },
];

export default function OperationsCenterPage() {
  const [selectedIncident, setSelectedIncident] = useState(ACTIVE_INCIDENTS[0]!);
  const [filterGov, setFilterGov] = useState<string>('all');

  const filteredIncidents =
    filterGov === 'all'
      ? ACTIVE_INCIDENTS
      : ACTIVE_INCIDENTS.filter((inc) => inc.governorate === filterGov);

  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col font-sans" dir="rtl">
      <ConsoleHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Operations Overview Title */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-ping" />
              <span className="text-xs font-mono text-[#00E5FF] uppercase tracking-wider">
                مركز القيادة والعمليات الوطني الموحد (CAD 911)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              إدارة وتوجيه بلاغات الطوارئ الميدانية
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-mono">آخر تحديث مباشر:</span>
            <span className="text-xs font-mono text-[#10B981] bg-[#10B981]/10 px-2.5 py-1 rounded-md border border-[#10B981]/30">
              ثانية واحدة مضت ●
            </span>
          </div>
        </div>

        {/* 4 Primary Top Metrics KPI */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5 shadow-xl">
            <span className="text-xs text-slate-400 block mb-1">البلاغات النشطة حالياً</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-white">4</span>
              <span className="text-xs text-emerald-400">متابعة فورية</span>
            </div>
          </div>

          <div className="bg-[#0E1726] border border-[#FF2A55]/40 rounded-2xl p-5 shadow-xl shadow-[#FF2A55]/10">
            <span className="text-xs text-slate-400 block mb-1">حالات حرجة (مهددة للحياة)</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-[#FF2A55]">2</span>
              <span className="text-xs text-[#FF2A55] font-bold animate-pulse">
                أولوية إنعاش قصوى
              </span>
            </div>
          </div>

          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5 shadow-xl">
            <span className="text-xs text-slate-400 block mb-1">
              وحدات إسعاف الدفاع المدني المتحركة
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-[#00E5FF]">4</span>
              <span className="text-xs text-slate-400">في الميدان</span>
            </div>
          </div>

          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5 shadow-xl">
            <span className="text-xs text-slate-400 block mb-1">
              مستجيبون متطوعون مرخصون متاحون
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-[#10B981]">24</span>
              <span className="text-xs text-emerald-400">على أهبة الاستعداد</span>
            </div>
          </div>
        </div>

        {/* Main Grid: Live Queue & Command Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Col: Incidents Queue */}
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <span>⚡ طابور البلاغات الميدانية</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#1E293B] text-slate-300 font-mono">
                  {filteredIncidents.length}
                </span>
              </h2>

              <select
                value={filterGov}
                onChange={(e) => setFilterGov(e.target.value)}
                className="bg-[#080D1A] border border-[#1E293B] rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none"
              >
                <option value="all">كافة المحافظات</option>
                <option value="عمّان">عمّان</option>
                <option value="الزرقاء">الزرقاء</option>
                <option value="إربد">إربد</option>
                <option value="العقبة">العقبة</option>
              </select>
            </div>

            <div className="space-y-3 overflow-y-auto max-h-[600px] pr-1">
              {filteredIncidents.map((inc) => {
                const isSelected = selectedIncident.id === inc.id;
                return (
                  <div
                    key={inc.id}
                    onClick={() => setSelectedIncident(inc)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#1E293B] border-[#00E5FF] shadow-lg shadow-[#00E5FF]/10 ring-1 ring-[#00E5FF]/40'
                        : 'bg-[#080D1A] border-[#1E293B] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold text-[#00E5FF]">{inc.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inc.severity === 'CRITICAL'
                            ? 'bg-[#FF2A55]/20 text-[#FF2A55] border border-[#FF2A55]/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {inc.severity === 'CRITICAL' ? '● حرج ESI-1' : '● عاجل ESI-2'}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white mb-1">
                      {inc.category} — {inc.governorate}
                    </h4>
                    <p className="text-xs text-slate-400 line-clamp-2 mb-2 leading-relaxed">
                      {inc.callerDescription}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-[#1E293B]/60 pt-2 font-mono">
                      <span>{inc.location}</span>
                      <span className="text-[#10B981]">{inc.timeAgo}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 2 Cols: Triage Decision & Operational Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Selected Incident Action Center */}
            <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-[#00E5FF]">
                      {selectedIncident.id}
                    </span>
                    <span className="text-xs text-slate-400">· {selectedIncident.governorate}</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-0.5">
                    {selectedIncident.category} — {selectedIncident.location}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-mono">تصنيف الفرز:</span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF2A55] text-white shadow-md shadow-[#FF2A55]/30">
                    {selectedIncident.severity === 'CRITICAL'
                      ? 'أحمر — خطر مهدد للحياة'
                      : 'برتقالي — عاجل'}
                  </span>
                </div>
              </div>

              {/* Caller Details & Diagnostic Quote */}
              <div className="bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4 space-y-2">
                <span className="text-xs font-bold text-slate-400">
                  إفادة المتصل الفورية المسجلة:
                </span>
                <p className="text-sm text-amber-200 italic leading-relaxed">
                  "{selectedIncident.callerDescription}"
                </p>
              </div>

              {/* Dispatch Coordination */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4">
                  <span className="text-slate-400 block mb-1">دورية إسعاف الدفاع المدني:</span>
                  <span className="font-bold text-white text-sm block mb-1">
                    {selectedIncident.officialAmbulance}
                  </span>
                  <span className="text-[#00E5FF] font-mono">قناة الاتصال اللاسلكي: VHF-CH-04</span>
                </div>

                <div className="bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4">
                  <span className="text-slate-400 block mb-1">المستجيب الأول المتطوع:</span>
                  <span className="font-bold text-emerald-400 text-sm block mb-1">
                    {selectedIncident.volunteerResponder}
                  </span>
                  <span className="text-slate-400 font-mono">
                    تحديث الموقع الجغرافي: متصل ومتحرك
                  </span>
                </div>
              </div>

              {/* Triage Decision Actions */}
              <div className="border-t border-[#1E293B] pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">تعديل التصنيف:</span>
                  <button className="px-2.5 py-1 rounded-lg bg-[#FF2A55]/20 text-[#FF2A55] border border-[#FF2A55]/40 text-xs font-bold">
                    حرج
                  </button>
                  <button className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold">
                    متوسط
                  </button>
                  <button className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
                    بسيط
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#10B981]/90 text-white font-bold text-xs shadow-md shadow-[#10B981]/20">
                    تأكيد إغلاق الحالة والتوثيق ✓
                  </button>
                </div>
              </div>
            </div>

            {/* 12 Governorates National Hospital Directory Baseline */}
            <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center justify-between">
                <span>🏥 مستشفيات الطوارئ المركزية في محافظات الأردن (12 محافظة)</span>
                <span className="text-xs font-mono text-[#00E5FF]">
                  وزارة الصحة والخدمات الطبية
                </span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {JORDAN_GOVERNORATES_HOSPITALS.map((h, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-2xl bg-[#080D1A] border border-[#1E293B] text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-white mb-1">
                      <span>{h.gov}</span>
                      <span className="text-[10px] text-[#10B981] font-mono">
                        {h.activeAmbulances} سيارات
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{h.hospital}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
