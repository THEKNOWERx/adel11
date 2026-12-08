'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ConsoleHeader } from '../../components/layout/ConsoleHeader';

// 11 Canonical Emergency Categories from First Response 911
const EMERGENCY_CATEGORIES = [
  {
    id: 'cardiac',
    labelAr: 'طارئ قلبي',
    labelEn: 'Cardiac Emergency',
    icon: '🫀',
    color: '#FF2A55',
  },
  {
    id: 'respiratory',
    labelAr: 'صعوبة تنفس',
    labelEn: 'Respiratory Distress',
    icon: '🫁',
    color: '#00E5FF',
  },
  { id: 'traffic', labelAr: 'حادث سير', labelEn: 'Traffic Accident', icon: '🚗', color: '#F59E0B' },
  {
    id: 'trauma',
    labelAr: 'نزيف وإصابات',
    labelEn: 'Bleeding & Trauma',
    icon: '🩹',
    color: '#FF2A55',
  },
  {
    id: 'unconscious',
    labelAr: 'فقدان وعي',
    labelEn: 'Unconsciousness',
    icon: '👤',
    color: '#8B5CF6',
  },
  { id: 'fire', labelAr: 'حريق', labelEn: 'Fire Incident', icon: '🔥', color: '#EF4444' },
  { id: 'poisoning', labelAr: 'تسمم', labelEn: 'Poisoning', icon: '⚠️', color: '#F97316' },
  { id: 'choking', labelAr: 'اختناق', labelEn: 'Choking', icon: '🌬️', color: '#06B6D4' },
  { id: 'seizure', labelAr: 'تشنجات ونوبات', labelEn: 'Seizures', icon: '⚡', color: '#EC4899' },
  {
    id: 'fracture',
    labelAr: 'سقوط وكسور',
    labelEn: 'Falls & Fractures',
    icon: '🦴',
    color: '#EAB308',
  },
  { id: 'other', labelAr: 'طارئ طبي آخر', labelEn: 'Other Medical', icon: '🩺', color: '#10B981' },
];

const QUICK_SCENARIOS = [
  'رجل في الستين سقط فجأة ويشكو من ألم شديد في الصدر ولا يستطيع التنفس جيداً',
  'حادث سير وصدم شخصين أحدهما فاقد الوعي وينزف من الرأس',
  'طفل يعاني من صعوبة بالغة بالتنفس مع زرقة في الشفتين إثر اختناق',
];

export default function InteractiveDemoPage() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('cardiac');
  const [incidentText, setIncidentText] = useState<string>(QUICK_SCENARIOS[0] ?? '');
  const [, setInLifeDanger] = useState<boolean>(true);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [cprCount, setCprCount] = useState<number>(0);
  const [cprRunning, setCprRunning] = useState<boolean>(false);

  // CPR Metronome (110 bpm = ~545ms)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cprRunning) {
      interval = setInterval(() => {
        setCprCount((prev) => (prev >= 30 ? 1 : prev + 1));
      }, 545);
    }
    return () => clearInterval(interval);
  }, [cprRunning]);

  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col font-sans" dir="rtl">
      <ConsoleHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Step Progress Controller Bar */}
        <div className="bg-[#0E1726] border border-[#1E293B] rounded-2xl p-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <span className="text-xs font-mono text-[#00E5FF] uppercase tracking-wider">
                محاكاة مسار الاستجابة المتكامل (10 مراحل)
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <span>المرحلة {currentStep} من 10:</span>
                <span className="text-[#FF2A55]">
                  {currentStep === 1 && 'طلب النجدة الطارئة SOS (المواطن)'}
                  {currentStep === 2 && 'قفل الموقع الجغرافي وتحديد الإحداثيات'}
                  {currentStep === 3 && 'تصنيف نوع الطارئ الطبي (11 فئة)'}
                  {currentStep === 4 && 'وصف الحالة (صوتي / نصي / سيناريوهات)'}
                  {currentStep === 5 && 'تقييم الخطر المباشر على الحياة'}
                  {currentStep === 6 && 'شاشة التتبع المباشر والإشعار المتزامن'}
                  {currentStep === 7 && 'استلام البلاغ وقبول المهمة (المستجيب)'}
                  {currentStep === 8 && 'ملاحة المستجيب وتأكيد الوصول للموقع'}
                  {currentStep === 9 && 'مساعد الإنعاش ومؤقت CPR في الميدان'}
                  {currentStep === 10 && 'توثيق البلاغ وإغلاقه في مركز العمليات 911'}
                </span>
              </h1>
            </div>

            {/* Stepper Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentStep((p) => Math.max(1, p - 1))}
                disabled={currentStep === 1}
                className="px-3 py-1.5 rounded-lg border border-[#1E293B] text-xs font-medium text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none"
              >
                السابق
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep((p) => Math.min(10, p + 1))}
                disabled={currentStep === 10}
                className="px-4 py-1.5 rounded-lg bg-[#FF2A55] text-xs font-bold text-white hover:bg-[#FF2A55]/90 disabled:opacity-30 shadow-md shadow-[#FF2A55]/30"
              >
                التالي ←
              </button>
            </div>
          </div>

          {/* Stepper Dots Track */}
          <div className="grid grid-cols-10 gap-1.5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStep(idx + 1)}
                className={`h-2 rounded-full transition-all ${
                  idx + 1 === currentStep
                    ? 'bg-[#FF2A55] shadow-lg shadow-[#FF2A55]/50'
                    : idx + 1 < currentStep
                      ? 'bg-[#00E5FF]'
                      : 'bg-[#1E293B]'
                }`}
                title={`الخطوة ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STEP 1: CITIZEN IDLE / SOS TRIGGER */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-2xl relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-[#1E293B] px-3 py-1 rounded-full text-xs text-slate-300 font-mono">
              GPS: عمّان — الدوار الرابع (31.9539, 35.9106)
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-4 mb-2">
              منظومة الاستجابة الطارئة الأولى
            </h2>
            <p className="text-sm text-slate-400 mb-10 max-w-md mx-auto leading-relaxed">
              إذا كنت تواجه حالة إسعافية حرجة، اضغط زر النجدة الفوري لإشعار الدفاع المدني وأقرب
              المستجيبين المرخصين في محيطك فوراً.
            </p>

            {/* Glowing Concentric Animated SOS Button */}
            <div className="flex items-center justify-center my-8">
              <div className="relative flex items-center justify-center">
                <div className="absolute w-64 h-64 rounded-full bg-[#FF2A55]/15 animate-ping" />
                <div className="absolute w-52 h-52 rounded-full bg-[#FF2A55]/25 animate-pulse" />
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="relative z-10 w-44 h-44 rounded-full bg-gradient-to-tr from-[#FF2A55] via-[#E11D48] to-[#9F1239] text-white flex flex-col items-center justify-center shadow-2xl shadow-[#FF2A55]/60 hover:scale-105 active:scale-95 transition-transform"
                >
                  <span className="text-4xl mb-1">🚨</span>
                  <span className="text-xl font-extrabold tracking-wider">S O S</span>
                  <span className="text-[11px] font-semibold text-rose-100">اطلب نجدة طارئة</span>
                </button>
              </div>
            </div>

            {/* 911 Hotline Direct Action */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
              <a
                href="tel:911"
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#1E293B] hover:bg-[#334155] text-white text-sm font-bold flex items-center justify-center gap-2 border border-slate-700 transition"
              >
                <span>📞</span>
                <span>الاتصال المباشر بالدفاع المدني 911</span>
              </a>
              <button
                onClick={() => setCurrentStep(2)}
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#00E5FF]/10 text-[#00E5FF] hover:bg-[#00E5FF]/20 border border-[#00E5FF]/30 text-sm font-semibold transition"
              >
                بدء البلاغ خطوة بخطوة ←
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: GPS RADAR LOCATION LOCK */}
        {/* ========================================================================= */}
        {currentStep === 2 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-8 text-center max-w-xl mx-auto shadow-2xl">
            <div className="w-32 h-32 mx-auto mb-6 relative flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-[#00E5FF]/30 animate-spin" />
              <div className="absolute w-24 h-24 rounded-full bg-[#00E5FF]/10 animate-ping" />
              <div className="w-16 h-16 rounded-full bg-[#00E5FF] text-[#080D1A] flex items-center justify-center text-2xl font-bold shadow-lg shadow-[#00E5FF]/40">
                📍
              </div>
            </div>

            <h3 className="text-xl font-bold text-white mb-2">جاري تثبيت الإحداثيات وقفل الموقع</h3>
            <p className="text-sm text-slate-400 mb-6">
              تم التحقق من إشارة الأقمار الصناعية بنجاح داخل حدود المملكة الأردنية الهاشمية.
            </p>

            <div className="bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4 text-right space-y-2 font-mono text-xs mb-6">
              <div className="flex justify-between text-slate-400">
                <span>المحافظة:</span>
                <span className="text-white font-bold">عمّان (Amman)</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>المنطقة التقريبية:</span>
                <span className="text-[#00E5FF]">قرب الدوار الرابع — جبل عمّان</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>الإحداثيات:</span>
                <span className="text-[#10B981]">31.9539° N, 35.9106° E</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>دقة الرادار:</span>
                <span className="text-emerald-400">± 12 متراً (دقة عالية)</span>
              </div>
            </div>

            <button
              onClick={() => setCurrentStep(3)}
              className="w-full py-3.5 rounded-xl bg-[#00E5FF] hover:bg-[#00E5FF]/90 text-[#080D1A] font-extrabold text-sm shadow-lg shadow-[#00E5FF]/20 transition"
            >
              تأكيد الموقع والمتابعة لتصنيف الحالة ←
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: 11 EMERGENCY CATEGORIES GRID */}
        {/* ========================================================================= */}
        {currentStep === 3 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto shadow-2xl">
            <div className="text-center mb-6">
              <span className="text-xs font-mono text-[#FF2A55] uppercase">
                التصنيف السريري الفوري
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
                ما هو نوع الطارئ الطبي الذي تشهده؟
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                حدد الفئة الأقرب لتوجيه التخصص والمعدات المناسبة
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
              {EMERGENCY_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between h-28 relative ${
                      isSelected
                        ? 'bg-[#1E293B] border-[#FF2A55] shadow-lg shadow-[#FF2A55]/20 ring-1 ring-[#FF2A55]'
                        : 'bg-[#080D1A] border-[#1E293B] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{cat.icon}</span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#FF2A55] text-white flex items-center justify-center text-xs font-bold">
                          ✓
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{cat.labelAr}</p>
                      <p className="text-[10px] text-slate-400 font-sans">{cat.labelEn}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setCurrentStep(4)}
              className="w-full py-3.5 rounded-xl bg-[#FF2A55] hover:bg-[#FF2A55]/90 text-white font-bold text-sm shadow-lg shadow-[#FF2A55]/30 transition"
            >
              متابعة إلى تفاصيل البلاغ ←
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 4: VOICE / TEXT MULTI-MODAL DESCRIPTION */}
        {/* ========================================================================= */}
        {currentStep === 4 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-2">وصف الحالة الإسعافية</h3>
            <p className="text-xs text-slate-400 mb-4">
              يمكنك كتابة ما تراه أو الضغط على أحد السيناريوهات الجاهزة لإرسال البلاغ في أسرع وقت.
            </p>

            {/* Quick Fill Preset Scenarios */}
            <div className="mb-4 space-y-2">
              <span className="text-[11px] text-slate-400 block">
                سيناريوهات سريعة (اضغط للتعبئة):
              </span>
              <div className="flex flex-col gap-2">
                {QUICK_SCENARIOS.map((scenario, i) => (
                  <button
                    key={i}
                    onClick={() => setIncidentText(scenario)}
                    className="p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] hover:border-[#00E5FF]/40 text-right text-xs text-slate-300 transition"
                  >
                    💡 {scenario}
                  </button>
                ))}
              </div>
            </div>

            {/* Textarea */}
            <div className="relative mb-4">
              <textarea
                value={incidentText}
                onChange={(e) => setIncidentText(e.target.value)}
                rows={4}
                className="w-full bg-[#080D1A] border border-[#1E293B] rounded-xl p-3.5 text-sm text-white focus:outline-none focus:border-[#00E5FF] resize-none"
                placeholder="صِف ما تراه بأي لهجة أو لغة..."
              />

              <button
                type="button"
                onClick={() => setIsRecording(!isRecording)}
                className={`absolute bottom-3 left-3 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                  isRecording
                    ? 'bg-[#FF2A55] text-white animate-pulse'
                    : 'bg-[#1E293B] text-slate-300 hover:text-white'
                }`}
              >
                <span>🎙️</span>
                <span>{isRecording ? 'جاري التسجيل...' : 'تسجيل صوتي'}</span>
              </button>
            </div>

            <button
              onClick={() => setCurrentStep(5)}
              className="w-full py-3.5 rounded-xl bg-[#FF2A55] hover:bg-[#FF2A55]/90 text-white font-bold text-sm shadow-lg shadow-[#FF2A55]/30 transition"
            >
              متابعة إلى تقييم خطورة الحالة ←
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 5: IMMEDIATE LIFE DANGER GATE */}
        {/* ========================================================================= */}
        {currentStep === 5 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-8 max-w-xl mx-auto shadow-2xl text-center">
            <span className="text-xs font-mono text-[#FF2A55] uppercase">
              بوابة الفرز الطارئ الحاسم
            </span>
            <div className="w-20 h-20 mx-auto my-4 rounded-full bg-[#FF2A55]/15 border border-[#FF2A55]/30 flex items-center justify-center text-4xl">
              ⚠️
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-2">
              هل يوجد شخص في خطر مباشر على الحياة؟
            </h3>
            <p className="text-xs text-slate-400 mb-8 max-w-md mx-auto leading-relaxed">
              الإجابة بـ "نعم" ترفع فوراً مستوى الإنذار إلى (أحمر — حرج ESI-1) وتطلق تنبيهاً ذو أولوية
              قصوى لغرفة عمليات الدفاع المدني.
            </p>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <button
                onClick={() => {
                  setInLifeDanger(true);
                  setCurrentStep(6);
                }}
                className="py-5 rounded-2xl bg-gradient-to-br from-[#FF2A55] to-[#9A0007] text-white font-extrabold text-lg shadow-xl shadow-[#FF2A55]/40 hover:scale-102 active:scale-95 transition-transform flex flex-col items-center justify-center gap-1"
              >
                <span className="text-2xl">🚨</span>
                <span>نعم — خطر مباشر</span>
                <span className="text-[10px] font-normal text-rose-200">توجيه فوري بدون تأخير</span>
              </button>

              <button
                onClick={() => {
                  setInLifeDanger(false);
                  setCurrentStep(6);
                }}
                className="py-5 rounded-2xl bg-[#080D1A] border border-[#1E293B] hover:border-slate-600 text-slate-200 font-bold text-lg hover:bg-[#1E293B]/40 active:scale-95 transition-all flex flex-col items-center justify-center gap-1"
              >
                <span className="text-2xl">🩺</span>
                <span>لا — حالة مستقرة</span>
                <span className="text-[10px] font-normal text-slate-400">فرز ومتابعة قياسية</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 6: CITIZEN LIVE TRACKING DASHBOARD */}
        {/* ========================================================================= */}
        {currentStep === 6 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {/* Left 2 Cols: Active Live Map & Timeline */}
            <div className="lg:col-span-2 bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#00E5FF]">FR-2026-4815</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FF2A55]/20 text-[#FF2A55] border border-[#FF2A55]/40 animate-pulse">
                      ● أحمر — حرجة مهددة للحياة
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    تم توجيه وحدة إسعاف ومستجيب أول معتمد
                  </p>
                </div>

                <div className="text-left font-mono">
                  <span className="text-xs text-slate-400 block">وقت الاستجابة التقديري:</span>
                  <span className="text-xl font-bold text-[#10B981]">04:15 دقيقة</span>
                </div>
              </div>

              {/* Simulated Visual Vector Map */}
              <div className="h-64 sm:h-80 bg-[#080D1A] rounded-2xl border border-[#1E293B] relative overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#00E5FF_1px,transparent_1px)] [background-size:16px_16px]" />

                {/* Caller Marker */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#FF2A55] text-white flex items-center justify-center font-bold text-lg shadow-lg shadow-[#FF2A55]/50 animate-pulse">
                    📍
                  </div>
                  <span className="mt-1 px-2 py-0.5 rounded bg-black/80 text-[10px] text-white font-mono border border-slate-700">
                    موقعك (الدوار الرابع)
                  </span>
                </div>

                {/* Assigned Ambulance Marker */}
                <div className="absolute top-1/4 right-1/4 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#00E5FF] text-[#080D1A] flex items-center justify-center font-bold text-base shadow-lg shadow-[#00E5FF]/40">
                    🚑
                  </div>
                  <span className="mt-1 px-2 py-0.5 rounded bg-black/80 text-[10px] text-[#00E5FF] font-mono border border-slate-700">
                    إسعاف الدفاع المدني (ETA 5د)
                  </span>
                </div>

                {/* Volunteer Responder Marker */}
                <div className="absolute bottom-1/4 left-1/3 flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-[#10B981] text-white flex items-center justify-center font-bold text-base shadow-lg shadow-[#10B981]/40">
                    🩺
                  </div>
                  <span className="mt-1 px-2 py-0.5 rounded bg-black/80 text-[10px] text-[#10B981] font-mono border border-slate-700">
                    عمر الزعبي (مسعف - ETA 4د)
                  </span>
                </div>
              </div>

              {/* Milestone Timeline */}
              <div className="space-y-3">
                <h4 className="text-xs font-mono text-slate-400 uppercase">
                  سجل مراحل الاستجابة الفورية
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center gap-2 text-emerald-400">
                    <span>✓</span> استلام البلاغ وتثبيت الـ GPS
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center gap-2 text-emerald-400">
                    <span>✓</span> تحليل الذكاء الاصطناعي: طارئ قلبي حرج
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center gap-2 text-emerald-400">
                    <span>✓</span> إشعار الدفاع المدني 911 وتوجيه دورية إسعاف
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#080D1A] border border-[#1E293B] flex items-center gap-2 text-[#00E5FF] animate-pulse">
                    <span>⏳</span> المستجيب الأول في الطريق إلى موقعك
                  </div>
                </div>
              </div>
            </div>

            {/* Right Col: Assigned Responder Profile Card */}
            <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 shadow-2xl flex flex-col justify-between space-y-6">
              <div>
                <span className="text-[11px] font-mono text-[#10B981] uppercase block mb-3">
                  المستجيب الأول المعيّن لموقعك
                </span>

                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#1E293B] border border-[#10B981] flex items-center justify-center text-2xl">
                    🩺
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white flex items-center gap-1.5">
                      عمر الزعبي
                      <span className="text-[#10B981] text-xs font-bold">✓ موثّق</span>
                    </h4>
                    <p className="text-xs text-slate-400">مسعف متقدم — مستشفى الجامعة الأردنية</p>
                    <p className="text-[11px] text-emerald-400 font-mono mt-0.5">
                      يبعد 3.6 كم · وصول خلال 4 دقائق
                    </p>
                  </div>
                </div>

                <div className="bg-[#080D1A] rounded-2xl p-4 border border-[#1E293B] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">رقم ترخيص المزاولة:</span>
                    <span className="font-mono text-white">MOH-PARA-9421</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">المعدات الميدانية:</span>
                    <span className="text-[#00E5FF]">حقيبة إنعاش + جهاز AED</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">الاستجابات المكتملة:</span>
                    <span className="text-[#10B981] font-bold">48 استجابة موثقة</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(7)}
                  className="w-full py-3 rounded-xl bg-[#00E5FF] hover:bg-[#00E5FF]/90 text-[#080D1A] font-extrabold text-xs shadow-lg shadow-[#00E5FF]/20 transition"
                >
                  الانتقال لشاشة المستجيب الأول (الخطوة 7) ←
                </button>
                <a
                  href="tel:911"
                  className="w-full py-2.5 rounded-xl bg-[#1E293B] text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-2 border border-slate-700 transition"
                >
                  <span>🚨</span> اتصال طوارئ بالدفاع المدني 911
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 7: RESPONDER ALERT & ACCEPTANCE */}
        {/* ========================================================================= */}
        {currentStep === 7 && (
          <div className="bg-[#0E1726] border border-[#FF2A55] rounded-3xl p-6 sm:p-8 max-w-xl mx-auto shadow-2xl shadow-[#FF2A55]/20 animate-pulse-ring">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-4 mb-4">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FF2A55] text-white">
                🚨 تنبيه استجابة عاجلة في محيطك
              </span>
              <span className="text-xs font-mono text-[#00E5FF]">3.6 كم · ETA 4 دقائق</span>
            </div>

            <h3 className="text-lg font-bold text-white mb-1">
              بلاغ طارئ: طارئ قلبي حرج (FR-2026-4815)
            </h3>
            <p className="text-xs text-slate-400 mb-4 font-mono">
              الموقع: عمّان — الدوار الرابع قرب البنك العربي
            </p>

            <div className="bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4 mb-6">
              <span className="text-[11px] text-slate-400 block mb-1">نص إفادة المتصل:</span>
              <p className="text-xs text-amber-200 italic leading-relaxed">"{incidentText}"</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(8)}
                className="py-3.5 rounded-xl bg-[#10B981] hover:bg-[#10B981]/90 text-white font-extrabold text-sm shadow-lg shadow-[#10B981]/30 transition"
              >
                ✓ قبول المهمة وبدء التحرك
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(6)}
                className="py-3.5 rounded-xl bg-[#1E293B] hover:bg-[#334155] text-slate-300 font-bold text-sm transition"
              >
                اعتذار (غير متاح حالياً)
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 8: RESPONDER IN-MISSION NAVIGATION */}
        {/* ========================================================================= */}
        {currentStep === 8 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto shadow-2xl text-center">
            <span className="text-xs font-mono text-[#00E5FF] uppercase">
              ملاحة المهمة الميدانية الحية
            </span>
            <h3 className="text-xl font-bold text-white mt-1 mb-4">التوجّه إلى موقع المصاب</h3>

            <div className="h-64 bg-[#080D1A] rounded-2xl border border-[#1E293B] relative flex items-center justify-center mb-6 overflow-hidden">
              <div className="text-center space-y-2">
                <span className="text-4xl animate-bounce inline-block">🧭</span>
                <p className="text-sm font-bold text-white">
                  المسار: شارع زهران باتجاه الدوار الرابع
                </p>
                <p className="text-xs text-[#10B981] font-mono">
                  السرعة: 45 كم/ساعة · المسافة المتبقية: 800 متر
                </p>
              </div>
            </div>

            <button
              onClick={() => setCurrentStep(9)}
              className="w-full py-4 rounded-xl bg-[#10B981] hover:bg-[#10B981]/90 text-white font-extrabold text-base shadow-xl shadow-[#10B981]/30 transition"
            >
              📍 وصلت إلى الموقع وبدأت تقديم الإسعاف ←
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 9: ON-SCENE CPR METRONOME & TOOLS */}
        {/* ========================================================================= */}
        {currentStep === 9 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto shadow-2xl">
            <div className="text-center mb-6">
              <span className="text-xs font-mono text-[#FF2A55] uppercase">
                أدوات الإنعاش في الميدان
              </span>
              <h3 className="text-xl font-bold text-white mt-1">
                مساعد الإنعاش القلبي الرئوي (CPR Metronome)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                معدل الضغط الموصى به طبياً: 100–120 ضغطة في الدقيقة
              </p>
            </div>

            {/* CPR Metronome Circle */}
            <div className="bg-[#080D1A] border border-[#1E293B] rounded-3xl p-8 text-center my-6">
              <div
                className={`w-36 h-36 mx-auto rounded-full border-4 flex flex-col items-center justify-center transition-all ${
                  cprRunning
                    ? 'border-[#FF2A55] bg-[#FF2A55]/10 scale-105 shadow-xl shadow-[#FF2A55]/30'
                    : 'border-slate-700 bg-transparent'
                }`}
              >
                <span className="text-4xl font-extrabold text-white font-mono">{cprCount}</span>
                <span className="text-[10px] text-slate-400 uppercase font-bold">ضغطة / 30</span>
              </div>

              <div className="flex items-center justify-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setCprRunning(!cprRunning)}
                  className={`px-6 py-2.5 rounded-full text-xs font-bold transition shadow-lg ${
                    cprRunning
                      ? 'bg-amber-500 text-black'
                      : 'bg-[#FF2A55] text-white shadow-[#FF2A55]/40'
                  }`}
                >
                  {cprRunning ? 'إيقاف الميترونوم ⏸' : 'تشغيل إيقاع الـ CPR (110 BPM) ▶'}
                </button>
                <button
                  type="button"
                  onClick={() => setCprCount(0)}
                  className="px-4 py-2.5 rounded-full bg-[#1E293B] text-slate-300 text-xs font-medium"
                >
                  إعادة تصفير ↺
                </button>
              </div>
            </div>

            <button
              onClick={() => setCurrentStep(10)}
              className="w-full py-3.5 rounded-xl bg-[#00E5FF] hover:bg-[#00E5FF]/90 text-[#080D1A] font-extrabold text-sm shadow-lg shadow-[#00E5FF]/20 transition"
            >
              وصول طاقم الدفاع المدني وتسليم الحالة ←
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 10: OPERATIONS RESOLUTION & AUDIT */}
        {/* ========================================================================= */}
        {currentStep === 10 && (
          <div className="bg-[#0E1726] border border-[#1E293B] rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto shadow-2xl space-y-6">
            <div className="border-b border-[#1E293B] pb-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-[#10B981] uppercase font-bold">
                  مركز العمليات والتحكم 911 — إغلاق وتوثيق الحالة
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  اكتمال الاستجابة بنجاح للبلاغ FR-2026-4815
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40">
                ✓ تم التسليم للإسعاف
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#080D1A] border border-[#1E293B]">
                <span className="text-slate-400 block mb-1">المستشفى المستهدف:</span>
                <span className="font-bold text-white">
                  مدينة الحسين الطبية (طوارئ الملكة رانيا)
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#080D1A] border border-[#1E293B]">
                <span className="text-slate-400 block mb-1">زمن الاستجابة الكلي:</span>
                <span className="font-mono font-bold text-[#00E5FF]">3 دقائق و 48 ثانية</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#080D1A] border border-[#1E293B]">
                <span className="text-slate-400 block mb-1">نقاط التقدير المكتسبة:</span>
                <span className="font-bold text-[#10B981]">+85 نقطة (تميز ميداني)</span>
              </div>
            </div>

            {/* QA Checklist */}
            <div className="bg-[#080D1A] border border-[#1E293B] rounded-2xl p-4 space-y-2 text-xs">
              <span className="font-bold text-slate-300 block mb-2">
                قائمة التحقق وضبط الجودة السريرية:
              </span>
              <div className="flex items-center gap-2 text-emerald-400">
                <span>✓</span> تم حضور المستجيب الأول وتطبيق بروتوكول الإنعاش القلبي الرئوي
              </div>
              <div className="flex items-center gap-2 text-emerald-400">
                <span>✓</span> وصول دورية إسعاف الدفاع المدني واستلام العلامات الحيوية
              </div>
              <div className="flex items-center gap-2 text-emerald-400">
                <span>✓</span> تشفير وتوثيق سجل البيانات وفق قانون حماية البيانات الشخصية الأردني
                (2023)
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/operations"
                className="flex-1 py-3.5 rounded-xl bg-[#00E5FF] hover:bg-[#00E5FF]/90 text-[#080D1A] font-extrabold text-center text-xs shadow-lg shadow-[#00E5FF]/20 transition"
              >
                فتح مركز القيادة والعمليات الوطني ←
              </Link>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="py-3.5 px-6 rounded-xl bg-[#1E293B] hover:bg-[#334155] text-slate-300 text-xs font-bold transition"
              >
                إعادة تشغيل المحاكاة من البداية ↺
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
