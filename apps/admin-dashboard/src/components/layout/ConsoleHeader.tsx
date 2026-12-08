'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function ConsoleHeader() {
  const pathname = usePathname();
  const [lang, setLang] = useState<'ar' | 'en' | 'fr'>('ar');
  const [activeRole, setActiveRole] = useState<'citizen' | 'responder' | 'operations'>(
    'operations',
  );

  const navLinks = [
    { href: '/demo', labelAr: 'العرض التفاعلي', labelEn: 'Interactive Demo', icon: '⚡' },
    { href: '/operations', labelAr: 'مركز العمليات', labelEn: 'Operations Center', icon: '🚨' },
    { href: '/ai', labelAr: 'الذكاء الاصطناعي', labelEn: 'AI Triage', icon: '🧠' },
    { href: '/network', labelAr: 'الشبكة الوطنية', labelEn: 'National Network', icon: '🏥' },
    { href: '/rewards', labelAr: 'المكافآت والتقدير', labelEn: 'Rewards & Badges', icon: '🏆' },
    { href: '/security', labelAr: 'الأمان والخصوصية', labelEn: 'Security & Privacy', icon: '🛡️' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#1E293B] bg-[#080D1A]/95 backdrop-blur-md">
      {/* 1. Top Amber Preview Warning Banner */}
      <div className="bg-amber-950/60 border-b border-amber-800/40 px-4 py-1.5 text-center text-xs text-amber-200 flex items-center justify-center gap-2">
        <span className="inline-block animate-pulse text-amber-400 font-bold">⚠️</span>
        <span>
          {lang === 'ar'
            ? 'نموذج أولي للعرض — جميع البيانات محاكاة ولا يوجد اتصال فعلي بالدفاع المدني أو المستشفيات. في حالات الطوارئ الحقيقية اتصل بـ 911 فوراً.'
            : 'Interactive Prototype — Simulated data for demonstration. For life-threatening emergencies, dial 911 immediately.'}
        </span>
      </div>

      {/* 2. Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <Link href="/demo" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF2A55] to-[#9A0007] p-0.5 shadow-lg shadow-[#FF2A55]/20 flex items-center justify-center">
              <span className="text-xl">🇯🇴</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-bold text-white tracking-wide font-mono">
                  FIRST RESPONSE 911
                </span>
                <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-[#FF2A55]/20 text-[#FF2A55] border border-[#FF2A55]/40">
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                الأردن · Jordan National Emergency Platform
              </p>
            </div>
          </Link>

          {/* Navigation Items */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href || (pathname === '/' && link.href === '/demo');
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#1E293B] text-[#00E5FF] shadow-sm border border-[#00E5FF]/30 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-[#0E1726]'
                  }`}
                >
                  <span>{link.icon}</span>
                  <span>{lang === 'ar' ? link.labelAr : link.labelEn}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Actions: 911 Hotline & Language Picker */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Direct 911 Hotline Button */}
            <a
              href="tel:911"
              className="px-3.5 py-1.5 rounded-full bg-[#FF2A55] hover:bg-[#FF2A55]/90 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-lg shadow-[#FF2A55]/30 transition-transform active:scale-95"
            >
              <span className="text-sm">🚨</span>
              <span>911</span>
            </a>

            {/* Language Switcher */}
            <div className="flex items-center bg-[#0E1726] border border-[#1E293B] rounded-lg p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2 py-1 rounded ${lang === 'ar' ? 'bg-[#1E293B] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                ع
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded ${lang === 'en' ? 'bg-[#1E293B] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('fr')}
                className={`px-2 py-1 rounded ${lang === 'fr' ? 'bg-[#1E293B] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                FR
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Persona / Role Switcher Bar */}
      <div className="bg-[#0E1726]/80 border-t border-[#1E293B]/70 px-4 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-[11px] font-medium">عرض الدور الميداني:</span>
            <div className="flex items-center bg-[#080D1A] border border-[#1E293B] rounded-lg p-0.5">
              <button
                onClick={() => setActiveRole('citizen')}
                className={`px-2.5 py-1 rounded text-xs transition-all flex items-center gap-1 ${
                  activeRole === 'citizen'
                    ? 'bg-[#FF2A55] text-white font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>👤</span> المواطن (Citizen)
              </button>
              <button
                onClick={() => setActiveRole('responder')}
                className={`px-2.5 py-1 rounded text-xs transition-all flex items-center gap-1 ${
                  activeRole === 'responder'
                    ? 'bg-[#00E5FF] text-[#080D1A] font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🩺</span> المستجيب (Responder)
              </button>
              <button
                onClick={() => setActiveRole('operations')}
                className={`px-2.5 py-1 rounded text-xs transition-all flex items-center gap-1 ${
                  activeRole === 'operations'
                    ? 'bg-[#10B981] text-white font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🏢</span> مركز العمليات (Operations)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-ping" />
              <span>محاكاة الحالات متصلة بالشبكة الوطنية 911</span>
            </div>
            <Link href="/demo" className="text-[#00E5FF] hover:underline font-mono text-[11px]">
              إعادة ضبط المحاكاة ↺
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
