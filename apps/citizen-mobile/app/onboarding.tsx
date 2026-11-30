import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTheme, PrimaryButton, SecondaryButton } from '@med-rescue/ui-components';
import { callEmergencyCivilDefense } from '../src/services/phoneDialer';

export default function OnboardingScreen() {
  const { tokens, t, isRTL, toggleLocale } = useTheme();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      icon: '🚨',
      titleAr: 'استجابة طوارئ سريعة وموثوقة',
      titleEn: 'Fast & Reliable Emergency Response',
      descriptionAr:
        'إرسال إحداثيات موقعك الدقيقة لفرق الإسعاف بضغطة زر SOS، مع توفير الاتصال الفوري المباشر بـ 911 في الحالات الحرجة.',
      descriptionEn:
        'Transmit your verified GPS coordinates to responders with one SOS hold, backed by instant 911 Civil Defense calling.',
    },
    {
      icon: '🏥',
      titleAr: 'دليل المستشفيات وأقسام الطوارئ',
      titleEn: 'Verified Hospital & Emergency Directory',
      descriptionAr:
        'تحديد أقرب مستشفيات وزارة الصحة والخدمات الطبية الملكية والقطاع الخاص في كافة محافظات المملكة الأردنية الهاشمية.',
      descriptionEn:
        'Locate the nearest emergency departments and verified hospitals across all Jordanian governorates.',
    },
    {
      icon: '🩺',
      titleAr: 'إسعافات أولية فورية بدون إنترنت',
      titleEn: 'Offline-Ready First Aid Protocols',
      descriptionAr:
        'إرشادات طبية معتمدة للإنعاش القلبي الرئوي والاختناق والنزيف تعمل بشكل كامل حتى في حال انقطاع شبكة الإنترنت.',
      descriptionEn:
        'Clinical resuscitation, choking, and hemorrhage protocols accessible anytime without cellular connectivity.',
    },
  ];

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      router.replace('/(auth)/login');
    }
  };

  const active = slides[currentSlide]!;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080D1A" />

      {/* Header with Language switch & Skip */}
      <View style={[styles.header, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <TouchableOpacity
          onPress={() => router.push('/language-selection')}
          style={styles.langPill}
        >
          <Text style={styles.langText}>🌐 {isRTL ? 'English' : 'عربي'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.skipText}>{t('تخطي', 'Skip')}</Text>
        </TouchableOpacity>
      </View>

      {/* Slide Content */}
      <View style={styles.slideContainer}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>{active.icon}</Text>
        </View>

        <Text style={[styles.title, { textAlign: isRTL ? 'right' : 'left' }]}>
          {t(active.titleAr, active.titleEn)}
        </Text>

        <Text style={[styles.description, { textAlign: isRTL ? 'right' : 'left' }]}>
          {t(active.descriptionAr, active.descriptionEn)}
        </Text>

        {/* Dots */}
        <View style={styles.dotsRow}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === currentSlide && styles.activeDot,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomSection}>
        <PrimaryButton
          titleAr={currentSlide === slides.length - 1 ? 'ابدأ الآن' : 'التالي'}
          titleEn={currentSlide === slides.length - 1 ? 'Get Started' : 'Next'}
          onPress={handleNext}
        />

        <TouchableOpacity
          style={styles.emergencyBanner}
          onPress={callEmergencyCivilDefense}
        >
          <Text style={styles.emergencyBannerText}>
            🚨 {t('في الحالات الحرجة اتصل فوراً بـ 911', 'In critical emergencies call 911 directly')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080D1A',
    justifyContent: 'space-between',
    padding: 24,
  },
  header: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  langPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#0E1726',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  langText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00E5FF',
  },
  skipText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
  },
  slideContainer: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  iconCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#0E1726',
    borderWidth: 1,
    borderColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  iconText: {
    fontSize: 52,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 16,
    lineHeight: 30,
  },
  description: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 22,
    marginBottom: 32,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E293B',
  },
  activeDot: {
    width: 24,
    backgroundColor: '#FF2A55',
  },
  bottomSection: {
    gap: 16,
  },
  emergencyBanner: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 42, 85, 0.15)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 42, 85, 0.4)',
  },
  emergencyBannerText: {
    color: '#FF2A55',
    fontWeight: '700',
    fontSize: 13,
  },
});
