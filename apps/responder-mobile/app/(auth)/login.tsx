import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  SearchInput,
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import { ResponderLoginSchema } from '../../src/validation/responderSchemas';
import { useResponderAuth } from '../../src/auth/ResponderAuthContext';

export default function ResponderLoginScreen() {
  const router = useRouter();
  const { t, isRTL, toggleLocale } = useTheme();
  const { requestOtp } = useResponderAuth();

  const [phoneNumber, setPhoneNumber] = useState('0791234567');
  const [licenseNumber, setLicenseNumber] = useState('JMA-EMT-2026-9921');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSendOtp = async () => {
    setErrorMsg(null);
    const result = ResponderLoginSchema.safeParse({ phoneNumber, licenseNumber });

    if (!result.success) {
      setErrorMsg(result.error.errors[0]?.message || 'بيانات الدخول غير مكتملة');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await requestOtp(phoneNumber);
      if (res.success) {
        router.push({
          pathname: '/(auth)/otp-verify',
          params: { phoneNumber, licenseNumber },
        });
      } else {
        setErrorMsg(res.message);
      }
    } catch {
      setErrorMsg(
        t(
          'حدث خطأ في الاتصال بنظام الاستجابة الطبية',
          'Connection error to responder dispatch system',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="بوابة المستجيب الميداني"
        titleEn="Responder Field Portal"
        subtitleAr="تسجيل دخول الكوادر الطبية والإسعافية المعتمدة"
        subtitleEn="Authorized Clinical Personnel Login"
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />
      <NetworkStatusIndicator isOffline={false} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { direction: isRTL ? 'rtl' : 'ltr' }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Security Banner */}
          <View style={styles.badgeBanner}>
            <Text style={styles.badgeTitle}>
              {t(
                'نظام الاستجابة الطبية الطارئة - المملكة الأردنية الهاشمية',
                'MED-RESCUE Hashemite Kingdom of Jordan',
              )}
            </Text>
            <Text style={styles.badgeSubtitle}>
              {t(
                'يتطلب هذا التطبيق اعتماداً مهنياً سارياً من نقابة الأطباء أو نقابة المهن الصحية أو الدفاع المدني.',
                'Requires an active clinical license from Jordan Medical Syndicate or Civil Defense Directorate.',
              )}
            </Text>
          </View>

          {/* Form */}
          <View style={styles.card}>
            <Text style={styles.inputLabel}>
              {t('رقم الهاتف الخلوي (الأردن)', 'Jordan Mobile Number')}
            </Text>
            <SearchInput
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholderAr={'07XXXXXXXX'}
              placeholderEn={'07XXXXXXXX'}
              style={styles.inputField}
            />

            <Text style={[styles.inputLabel, { marginTop: 16 }]}>
              {t('رقم ترخيص النقابة / مزاولة المهنة (Syndicate ID)', 'Syndicate License ID')}
            </Text>
            <SearchInput
              value={licenseNumber}
              onChangeText={setLicenseNumber}
              placeholderAr={'مثال: JMA-EMT-2026-9921'}
              placeholderEn={'e.g. JMA-EMT-2026-9921'}
              style={styles.inputField}
            />

            {errorMsg ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={{ marginTop: 24 }}>
              <PrimaryButton
                titleAr="طلب رمز التحقق الفوري (OTP)"
                titleEn="Request Verification OTP"
                onPress={handleSendOtp}
                isLoading={isSubmitting}
                disabled={isSubmitting}
              />
            </View>
          </View>

          {/* Compliance & Audit Footer */}
          <View style={styles.complianceBox}>
            <Text style={styles.complianceText}>
              {t(
                '🔒 تخضع كافة عمليات تسجيل الدخول والمهام الميدانية والمواقع الجغرافية لرقابة وإشراف مركز العمليات الطبية وسجلات التدقيق غير القابلة للتعديل بموجب قانون حماية البيانات الشخصية الأردني.',
                '🔒 All logins, dispatch runs, and GPS telemetries are monitored and logged in compliance with Jordan Personal Data Protection Law.',
              )}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A192F',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  badgeBanner: {
    backgroundColor: '#0F2744',
    borderColor: '#1E3A8A',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  badgeTitle: {
    color: '#38BDF8',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  badgeSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#132238',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  inputLabel: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputField: {
    backgroundColor: '#0B1524',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#FFFFFF',
    paddingHorizontal: 12,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '600',
  },
  complianceBox: {
    marginTop: 24,
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(30, 41, 59, 0.4)',
  },
  complianceText: {
    color: '#64748B',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
