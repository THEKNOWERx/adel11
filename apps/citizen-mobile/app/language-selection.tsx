import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTheme, AppHeader, PrimaryButton } from '@med-rescue/ui-components';

export default function LanguageSelectionScreen() {
  const { tokens, locale, setLocale, t, isRTL } = useTheme();

  const handleSelect = (selected: 'ar' | 'en') => {
    setLocale(selected);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="اختيار لغة التطبيق"
        titleEn="Select Application Language"
        subtitleAr="يرجى تحديد لغة الواجهة المفضلة"
        subtitleEn="Please select your preferred language"
        onBack={() => router.back()}
      />

      <View style={styles.content}>
        <Text style={[styles.heading, { textAlign: isRTL ? 'right' : 'left' }]}>
          {t('اللغة المفضلة للتواصل الطبي والإنذارات', 'Preferred Language for Medical Advisories')}
        </Text>

        {/* Arabic Option */}
        <TouchableOpacity
          style={[
            styles.languageCard,
            locale === 'ar' && styles.selectedCard,
          ]}
          onPress={() => handleSelect('ar')}
          accessibilityRole="radio"
          accessibilityState={{ selected: locale === 'ar' }}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.flag}>🇯🇴</Text>
            <View style={styles.textBlock}>
              <Text style={styles.langName}>العربية (الأردن)</Text>
              <Text style={styles.langSubtext}>واجهة باللغة العربية مع دعم كامل لاتجاه القراءة (RTL)</Text>
            </View>
          </View>
          {locale === 'ar' && <Text style={styles.checkmark}>✓</Text>}
        </TouchableOpacity>

        {/* English Option */}
        <TouchableOpacity
          style={[
            styles.languageCard,
            locale === 'en' && styles.selectedCard,
          ]}
          onPress={() => handleSelect('en')}
          accessibilityRole="radio"
          accessibilityState={{ selected: locale === 'en' }}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.flag}>🌐</Text>
            <View style={styles.textBlock}>
              <Text style={styles.langName}>English</Text>
              <Text style={styles.langSubtext}>English interface with Left-to-Right layout (LTR)</Text>
            </View>
          </View>
          {locale === 'en' && <Text style={styles.checkmark}>✓</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          titleAr="تأكيد ومتابعة"
          titleEn="Confirm & Continue"
          onPress={() => router.back()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'space-between',
  },
  content: {
    padding: 20,
    flex: 1,
  },
  heading: {
    fontSize: 16,
    color: '#475569',
    marginBottom: 20,
    fontWeight: '500',
  },
  languageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedCard: {
    borderColor: '#0A2540',
    backgroundColor: '#F0F4F8',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flag: {
    fontSize: 32,
    marginRight: 14,
    marginLeft: 6,
  },
  textBlock: {
    flex: 1,
  },
  langName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0A2540',
    marginBottom: 4,
  },
  langSubtext: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  checkmark: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0D9488',
    marginLeft: 12,
  },
  footer: {
    padding: 20,
  },
});
