'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Locale = 'ar' | 'en';

interface LanguageContextType {
  locale: Locale;
  isRTL: boolean;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  t: (ar: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('ar');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('med_rescue_dashboard_locale') as Locale;
      if (saved === 'ar' || saved === 'en') {
        setLocaleState(saved);
      }
    }
  }, []);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    if (typeof window !== 'undefined') {
      localStorage.setItem('med_rescue_dashboard_locale', newLocale);
      document.documentElement.dir = newLocale === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = newLocale;
    }
  };

  const toggleLocale = () => {
    setLocale(locale === 'ar' ? 'en' : 'ar');
  };

  const isRTL = locale === 'ar';

  const t = (ar: string, en: string): string => {
    return locale === 'ar' ? ar : en;
  };

  return (
    <LanguageContext.Provider value={{ locale, isRTL, setLocale, toggleLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
