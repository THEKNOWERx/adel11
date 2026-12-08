'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';

export default function LoginPage() {
  const router = useRouter();
  const { t, isRTL, toggleLocale, locale } = useLanguage();
  const { login, isLoading } = useAuth();

  const [phone, setPhone] = useState('0790001122');
  const [otp, setOtp] = useState('123456');
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!phone || !otp) {
      setErrorMsg(t('يرجى ملء جميع الحقول المطلوبة', 'Please fill in all required fields'));
      return;
    }

    const success = await login(phone, otp);
    if (success) {
      router.push('/overview');
    } else {
      setErrorMsg(
        t(
          'بيانات الاعتماد غير صحيحة أو الحساب غير مصرح له',
          'Invalid credentials or unauthorized user',
        ),
      );
    }
  };

  return (
    <div
      className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Top Locale Switcher */}
      <div className="absolute top-6 ltr:right-6 rtl:left-6">
        <button
          onClick={toggleLocale}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          {locale === 'ar' ? 'English' : 'عربي'}
        </button>
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Brand Banner */}
        <div className="bg-[#0A2540] p-6 text-center text-white">
          <div className="w-12 h-12 rounded-xl bg-[#006699] flex items-center justify-center font-black text-xl mx-auto mb-3 shadow-md">
            MR
          </div>
          <h1 className="text-xl font-bold tracking-tight">MED-RESCUE OPERATIONS</h1>
          <p className="text-xs text-sky-400 mt-1 font-medium">
            {t(
              'بوابة الإدارة والعمليات المركزية - المملكة الأردنية الهاشمية',
              'Central Operations Portal - Hashemite Kingdom of Jordan',
            )}
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="p-6 space-y-4">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 leading-relaxed">
            {t(
              '🔒 الدخول مقتصر على موظفي غرفة العمليات، المشرفين السريريين، ومدراء المنظومة المعتمدين.',
              '🔒 Restricted access: Authorized dispatchers, medical supervisors, and platform administrators only.',
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('رقم الهاتف المصرح به (الأردن)', 'Authorized Mobile Number (Jordan)')}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="079XXXXXXXX"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#006699]/40"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('رمز التحقق الآمن (OTP)', 'Security OTP Code')}
            </label>
            <input
              type="password"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              maxLength={6}
              className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest text-center rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#006699]/40"
              required
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <Button type="submit" className="w-full mt-2" loading={isLoading}>
            {t('تسجيل الدخول إلى غرفة العمليات', 'Authenticate & Enter Operations')}
          </Button>

          {/* Quick Demo Pre-fills */}
          <div className="pt-4 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 font-medium">
              {t('أو الدخول السريع لأغراض المراجعة:', 'Quick role demo credentials:')}
            </span>
            <div className="flex justify-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => {
                  setPhone('0790001122');
                  setOtp('123456');
                }}
                className="text-[11px] px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhone('0793334455');
                  setOtp('123456');
                }}
                className="text-[11px] px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium"
              >
                Dispatcher
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhone('0787778899');
                  setOtp('123456');
                }}
                className="text-[11px] px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium"
              >
                Supervisor
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
