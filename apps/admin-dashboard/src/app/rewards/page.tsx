'use client';

import React from 'react';
import { ConsoleHeader } from '../../components/layout/ConsoleHeader';

const LEADERBOARD = [
  {
    rank: 1,
    name: 'د. ليث الحمدان',
    role: 'طبيب طوارئ',
    gov: 'عمّان',
    points: 3450,
    tier: 'الأثر الوطني',
    badge: '🥇 وسام الإنعاش الذهبي',
  },
  {
    rank: 2,
    name: 'عمر الزعبي',
    role: 'مسعف متقدم',
    gov: 'عمّان',
    points: 2890,
    tier: 'القيادة الميدانية',
    badge: '🥈 وسام سرعة الاستجابة',
  },
  {
    rank: 3,
    name: 'يوسف العبادي',
    role: 'مسعف أول',
    gov: 'البلقاء',
    points: 2410,
    tier: 'القيادة الميدانية',
    badge: '🥉 درع التميز الإسعافي',
  },
  {
    rank: 4,
    name: 'د. سارة البطاينة',
    role: 'طبيبة عامة',
    gov: 'إربد',
    points: 1980,
    tier: 'التميز الميداني',
    badge: '🏅 نجمة الإنقاذ',
  },
  {
    rank: 5,
    name: 'مها الرواشدة',
    role: 'ممرضة عناية حثيثة',
    gov: 'الكرك',
    points: 1650,
    tier: 'التميز الميداني',
    badge: '🏅 نجمة الرعاية الحثيثة',
  },
];

const BADGES = [
  {
    icon: '🫀',
    title: 'منقذ الحياة (Life Saver)',
    desc: 'إجراء إنعاش قلبي رئوي ناجح قبل وصول الدفاع المدني',
    count: 18,
  },
  {
    icon: '⚡',
    title: 'الاستجابة الخاطفة (Flash Response)',
    desc: 'الوصول للموقع في أقل من 3 دقائق من لحظة التنبيه',
    count: 42,
  },
  {
    icon: '🩺',
    title: 'سفير الميدان (Field Mentor)',
    desc: 'إكمال أكثر من 30 مهمة استجابة موثقة بنجاح تام',
    count: 12,
  },
  {
    icon: '🛡️',
    title: 'حارس المجتمع (Community Shield)',
    desc: 'التواجد المستمر في المناطق ذات الكثافة المرتفعة',
    count: 29,
  },
];

export default function RewardsPage() {
  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col font-sans" dir="rtl">
      <ConsoleHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🏆</span>
              <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">
                منظومة المكافآت والتقدير الميداني (Volunteer Recognition & Gamification)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              تكريم الكفاءات الطبية والمسعفين المتطوعين في الأردن
            </h1>
          </div>

          <div className="px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-mono text-amber-300">
            نظام نقاط محمي ضد الاحتيال · احتساب عند التوثيق الرسمي فقط ●
          </div>
        </div>

        {/* 4 Tiers Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-xs text-slate-400">مستوى المشاركة (0 - 500)</span>
            <p className="text-xl font-bold text-white mt-1">المستجيب المبتدئ</p>
            <span className="text-[11px] text-slate-500 font-mono mt-2 block">
              شارة الاعتماد الأساسية
            </span>
          </div>

          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-xs text-slate-400">مستوى التميز (500 - 1000)</span>
            <p className="text-xl font-bold text-[#00E5FF] mt-1">التميز الميداني</p>
            <span className="text-[11px] text-slate-500 font-mono mt-2 block">
              أولوية توجيه المهام
            </span>
          </div>

          <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-xs text-slate-400">مستوى القيادة (1000 - 2000)</span>
            <p className="text-xl font-bold text-[#10B981] mt-1">القيادة الإسعافية</p>
            <span className="text-[11px] text-slate-500 font-mono mt-2 block">
              تدريب وتوجيه الفرق
            </span>
          </div>

          <div className="bg-[#0E1726] border border-amber-500/40 rounded-2xl p-5 shadow-lg shadow-amber-500/10">
            <span className="text-xs text-slate-400">الأثر الوطني (+2000 نقطة)</span>
            <p className="text-xl font-bold text-amber-400 mt-1">وسام الأثر الوطني</p>
            <span className="text-[11px] text-amber-500/80 font-mono mt-2 block">
              تكريم رسمي سنوي
            </span>
          </div>
        </div>

        {/* Strict Formula Explanation Card */}
        <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-xl space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span>⚖️ المعادلة الرقمية الصارمة لاحتساب النقاط (مقاومة للتلاعب)</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            لا تُمنح النقاط لمجرد قبول البلاغ، بل تُحتسب حصراً بعد توثيق وإغلاق الحالة بواسطة مركز
            عمليات 911 وتأكيد حضور المستجيب في الموقع وتسليم المريض لطاقم الإسعاف.
          </p>
          <div className="p-3.5 rounded-2xl bg-[#080D1A] border border-[#1E293B] font-mono text-xs text-[#00E5FF] overflow-x-auto">
            النقاط = [قيمة الخطورة: حرج (60) / متوسط (40) / بسيط (20)] + [التزام البروتوكول الطبي
            (15)] + [تقييم الجودة × 5]
          </div>
        </div>

        {/* Badges Grid */}
        <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="text-sm font-bold text-white">الأوسمة الميدانية المعتمدة</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BADGES.map((b, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-[#080D1A] border border-[#1E293B] flex flex-col justify-between"
              >
                <div>
                  <span className="text-3xl block mb-2">{b.icon}</span>
                  <h4 className="text-sm font-bold text-white">{b.title}</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{b.desc}</p>
                </div>
                <div className="mt-4 pt-2 border-t border-[#1E293B] flex justify-between items-center text-[11px]">
                  <span className="text-slate-500">تم منحها لـ:</span>
                  <span className="font-mono font-bold text-[#10B981]">{b.count} مسعف</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* National Leaderboard */}
        <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center justify-between">
            <span>لوحة الشرف الوطنية للمستجيبين (Top 5 Leaderboard)</span>
            <span className="text-xs font-mono text-amber-400">تحديث شهري دوري</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#080D1A] text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="p-3">الترتيب</th>
                  <th className="p-3">المستجيب</th>
                  <th className="p-3">التخصص</th>
                  <th className="p-3">المحافظة</th>
                  <th className="p-3">المستوى</th>
                  <th className="p-3">الوسام الفخري</th>
                  <th className="p-3">مجموع النقاط</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {LEADERBOARD.map((item) => (
                  <tr key={item.rank} className="hover:bg-[#1E293B]/40 transition">
                    <td className="p-3 font-mono font-bold text-amber-400 text-sm">#{item.rank}</td>
                    <td className="p-3 font-bold text-white">{item.name}</td>
                    <td className="p-3 text-slate-300">{item.role}</td>
                    <td className="p-3 font-mono text-slate-400">{item.gov}</td>
                    <td className="p-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/30">
                        {item.tier}
                      </span>
                    </td>
                    <td className="p-3 text-slate-200">{item.badge}</td>
                    <td className="p-3 font-mono font-bold text-[#10B981] text-sm">
                      {item.points} نقطة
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
