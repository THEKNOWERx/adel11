/**
 * MED-RESCUE Design System - Accessibility & Internationalization (RTL/LTR)
 */

export type SupportedLocale = 'ar' | 'en';

export const accessibility = {
  // Supported Locales
  supportedLocales: ['ar', 'en'] as const,
  defaultLocale: 'ar' as const,

  // Text Direction Mapping
  direction: {
    ar: 'rtl' as const,
    en: 'ltr' as const,
  },

  // WCAG 2.1 Contrast Standards
  contrastRatios: {
    normalTextAA: 4.5,
    largeTextAA: 3.0,
    normalTextAAA: 7.0,
    largeTextAAA: 4.5,
    emergencyCriticalRequired: 7.0, // Minimum for emergency SOS and medical indicators
  },

  // Motion Policy: Zero dizzying animations. Gentle linear transitions only.
  motion: {
    allowReducedMotion: true,
    emergencyPulseDurationMs: 1500, // Calm, non-flashing breath pulse
    screenTransitionMs: 200,        // Rapid, minimal transition for high responsiveness
    modalTransitionMs: 150,
  },

  // Screen Reader Accessibility Labels (Bilingual AR / EN)
  ariaLabels: {
    sosEmergencyButton: {
      ar: 'زر طلب النجدة الطارئة الفوري. اضغط واستمر لمدة ثلاث ثوانٍ للإرسال.',
      en: 'Immediate emergency SOS button. Press and hold for three seconds to dispatch assistance.',
    },
    call911Backup: {
      ar: 'اتصال مباشر برقم طوارئ الدفاع المدني الأردني 911.',
      en: 'Direct emergency telephone call to Jordan Civil Defense 911.',
    },
    firstAidNavigation: {
      ar: 'دليل الإسعافات الأولية الطبية الفوري بدون اتصال بالإنترنت.',
      en: 'Immediate offline-ready first aid medical guides.',
    },
    responderOnDutyToggle: {
      ar: 'تبديل حالة الجاهزية للمستجيب الميداني. التشغيل يبدأ في استقبال حالات الطوارئ القريبة.',
      en: 'Toggle field responder duty readiness. Enabling receives proximity dispatch requests.',
    },
    networkOfflineBanner: {
      ar: 'تنبيه: أنت الآن في وضع عدم الاتصال. تم تحميل بيانات الإسعاف الأولية المجهزة مسبقاً محلياً.',
      en: 'Alert: Offline mode active. Cached first aid and emergency guidelines are locally available.',
    },
  },
} as const;

export type AccessibilityTokens = typeof accessibility;
