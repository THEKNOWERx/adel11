'use client';

import React, { useState } from 'react';
import { ConsoleHeader } from '../../components/layout/ConsoleHeader';

export default function AiTriagePage() {
  const [inputText, setInputText] = useState(
    'رجل في الستين سقط فجأة ويشكو من ألم شديد وضغط في الصدر يمتد للذراع الأيسر ولا يستطيع التقاط أنفاسه',
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const sampleScenarios = [
    'رجل في الستين سقط فجأة ويشكو من ألم شديد وضغط في الصدر يمتد للذراع الأيسر ولا يستطيع التقاط أنفاسه',
    'طفل في الثالثة من عمره ابتلع قطعة حلوى صلبة ويسعل بشدة مع ازرقاق في الشفاه والوجه',
    'سقوط عامل بناء من الطابق الثاني مع نزيف غزير من الفخذ واشتباه كسر في الحوض',
  ];

  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col font-sans" dir="rtl">
      <ConsoleHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🧠</span>
              <span className="text-xs font-mono text-[#00E5FF] uppercase tracking-wider">
                محرك التقييم والفرز الإسعافي الذكي (Clinical AI Engine)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              التحليل الفوري لبلاغات الطوارئ باللغة العربية
            </h1>
          </div>

          <div className="px-3 py-1.5 rounded-full bg-[#1E293B] border border-[#00E5FF]/30 text-xs font-mono text-[#00E5FF] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-pulse" />
            <span>المحرك المدمج: معتمد وفق معايير WHO BEC</span>
          </div>
        </div>

        {/* 2-Col Grid: Input vs Diagnostic Output */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Natural Language Input & Voice */}
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-white">إدخال إفادة المتصل أو التسجيل الصوتي</h2>
            <p className="text-xs text-slate-400">
              يقبل المحرك الإدخال باللهجة الأردنية العامية، الفصحى، الإنجليزية، والفرنسية.
            </p>

            <div className="space-y-2">
              <span className="text-[11px] text-slate-400 block">سيناريوهات تجريبية جاهزة:</span>
              <div className="flex flex-col gap-2">
                {sampleScenarios.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => setInputText(s)}
                    className="p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] hover:border-[#00E5FF]/40 text-right text-xs text-slate-300 transition"
                  >
                    💡 {s}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              rows={5}
              className="w-full bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-[#00E5FF] resize-none leading-relaxed"
              placeholder="اكتب ما تراه بدقة..."
            />

            <button
              onClick={() => {
                setIsAnalyzing(true);
                setTimeout(() => setIsAnalyzing(false), 600);
              }}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0D9488] text-[#080D1A] font-extrabold text-sm shadow-lg shadow-[#00E5FF]/20 hover:opacity-95 transition"
            >
              {isAnalyzing
                ? 'جاري التحليل السريري...'
                : 'تشغيل محرك الفرز واستخراج مؤشرات الخطر ⚡'}
            </button>
          </div>

          {/* Right Column: AI Triage Diagnostics Breakdown */}
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h2 className="text-base font-bold text-white">النتيجة والفرز السريري المستخرج</h2>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF2A55] text-white shadow-md shadow-[#FF2A55]/30">
                ● أحمر حرج (ESI-1 Resuscitation)
              </span>
            </div>

            {/* Extracted Danger Signs */}
            <div>
              <span className="text-xs font-bold text-slate-300 block mb-2">
                مؤشرات الخطر الحرج المكتشفة:
              </span>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF2A55]/20 text-[#FF2A55] border border-[#FF2A55]/40">
                  ⚠️ ألم شديد وضغط في الصدر
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF2A55]/20 text-[#FF2A55] border border-[#FF2A55]/40">
                  ⚠️ امتداد الألم للذراع الأيسر
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF2A55]/20 text-[#FF2A55] border border-[#FF2A55]/40">
                  ⚠️ ضيق حاد في التنفس
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  ⚠️ الفئة العمرية: فوق 60 سنة
                </span>
              </div>
            </div>

            {/* Category Probability Bars */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-300 block">
                التوزيع الاحتمالي للتشخيص الأولي:
              </span>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-white font-bold">
                    طارئ قلبي وعائي (متلازمة الشريان التاجي الحادة ACS)
                  </span>
                  <span className="font-mono text-[#FF2A55] font-bold">88%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#080D1A] overflow-hidden">
                  <div className="h-full bg-[#FF2A55] rounded-full" style={{ width: '88%' }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">انسداد رئوي / ضائقة تنفسية حادة</span>
                  <span className="font-mono text-[#00E5FF]">9%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#080D1A] overflow-hidden">
                  <div className="h-full bg-[#00E5FF] rounded-full" style={{ width: '9%' }} />
                </div>
              </div>
            </div>

            {/* Recommended Responder Tier */}
            <div className="bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4 text-xs space-y-2">
              <span className="font-bold text-[#10B981] block">التوصية الميدانية للعمليات:</span>
              <p className="text-slate-300 leading-relaxed">
                توجيه مسعف متقدم يحمل جهاز صدمات كهربائية (AED) وحقيبة إنعاش فوراً، مع إشعار وحدة
                عناية حثيثة متقدمة من الدفاع المدني (ALS).
              </p>
            </div>

            {/* Safety Disclaimers */}
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/40 text-[11px] text-amber-200 space-y-1">
              <p>
                🛡️ <strong>ضمانات السلامة:</strong>
              </p>
              <p>1. الذكاء الاصطناعي لا يؤخر أبداً إرسال دورية الدفاع المدني 911.</p>
              <p>
                2. لا يقوم النظام بتشخيص نهائي أو وصف أدوية، بل يفرز درجة الخطورة وفق بروتوكولات
                الطوارئ.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
