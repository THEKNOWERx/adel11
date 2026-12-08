import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { designTokens, SupportedLocale } from '@med-rescue/design-tokens';

export interface ThemeContextValue {
  tokens: typeof designTokens;
  locale: SupportedLocale;
  direction: 'rtl' | 'ltr';
  isRTL: boolean;
  setLocale: (locale: SupportedLocale) => void;
  toggleLocale: () => void;
  t: (arText: string, enText: string) => string;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  children: ReactNode;
  initialLocale?: SupportedLocale;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children, initialLocale = 'ar' }) => {
  const [locale, setLocale] = useState<SupportedLocale>(initialLocale);

  const isRTL = locale === 'ar';
  const direction = isRTL ? 'rtl' : 'ltr';

  const toggleLocale = () => {
    setLocale((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  const t = (arText: string, enText: string): string => {
    return isRTL ? arText : enText;
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      tokens: designTokens,
      locale,
      direction,
      isRTL,
      setLocale,
      toggleLocale,
      t,
    }),
    [locale, isRTL, direction],
  );

  return React.createElement(ThemeContext.Provider, { value }, children);
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    // Graceful fallback for non-wrapped components or tests
    const defaultIsRTL = true;
    return {
      tokens: designTokens,
      locale: 'ar',
      direction: 'rtl',
      isRTL: defaultIsRTL,
      setLocale: () => {},
      toggleLocale: () => {},
      t: (arText: string, enText: string) => (defaultIsRTL ? arText : enText),
    };
  }
  return context;
};
