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
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  SecondaryButton,
  SearchInput,
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import { ResponderOtpSchema } from '../../src/validation/responderSchemas';
import { useResponderAuth } from '../../src/auth/ResponderAuthContext';

export default function ResponderOtpVerifyScreen() {
  const router = useRouter();
  const { tokens, t, isRTL, toggleLocale } = useTheme();
  const { verifyOtp, requestOtp } = useResponderAuth();
  const params = useLocalSearchParams<{ phoneNumber?: string; licenseNumber?: string }>();

  const phoneNumber = params.phoneNumber || '0791234567';
  const licenseNumber = params.licenseNumber || 'JMA-EMT-2026-9921';

  const [otpCode, setOtpCode] = useState('123456');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);

  const handleVerify = async () => {
    setErrorMsg(null);
    const result = ResponderOtpSchema.safeParse({ otpCode });

    if (!result.success) {
      setErrorMsg(result.error.errors[0]?.message || 'يرجى إدخال رمز تحقق صحيح من 6 أرقام');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await verifyOtp(phoneNumber, otpCode, licenseNumber);
      if (res.success) {
        router.replace('/(tabs)');
      } else {
        setErrorMsg(res.error || 'رمز التحقق غير صحيح أو الحساب غير معتمد');
      }
    } catch {
      setErrorMsg(t('خطأ أثناء التحقق من الاعتماد الإسعافي', 'Verification error'));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg(null);
    try {
      const res = await requestOtp(phoneNumber);
      if (res.success) {
        setResendCooldown(60);
      } else {
        setErrorMsg(res.message);
      }
    } catch {
      setErrorMsg('تعذر إعادة إرسال الرمز');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="التحقق من الهوية المهنية"
        titleEn="Professional Verification"
        subtitleAr={`رمز التحقق المرسل إلى ${phoneNumber}`}
        subtitleEn={`OTP sent to ${phoneNumber}`}
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />
      <NetworkStatusIndicator isConnected={true} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { direction: isRTL ? 'rtl' : 'ltr' },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.title}>
              {t('إدخال رمز التحقق (OTP)', 'Enter 6-digit OTP')}
            </Text>
            <Text style={styles.subtitle}>
              {t(
                `تم إرسال رمز أمان عبر الرسائل القصيرة للتحقق من هوية حامل ترخيص: ${licenseNumber}`,
                `A security code was sent to verify license holder: ${licenseNumber}`
              )}
            </Text>

            <View style={{ marginVertical: 20 }}>
              <SearchInput
                value={otpCode}
                onChangeText={setOtpCode}
                placeholder="123456"
                style={styles.otpInput}
              />
            </View>

            {errorMsg ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={{ marginTop: 24, gap: 12 }}>
              <PrimaryButton
                labelAr="تأكيد الاعتماد والدخول إلى غرفة العمليات"
                labelEn="Confirm Verification & Enter Field"
                onPress={handleVerify}
                loading={isVerifying}
                disabled={isVerifying}
              />

              <SecondaryButton
                labelAr="الرجوع لتعديل البيانات"
                labelEn="Back to Edit Credentials"
                onPress={() => router.back()}
              />
            </View>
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
  card: {
    backgroundColor: '#132238',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginTop: 20,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  otpInput: {
    backgroundColor: '#0B1524',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: 8,
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 8,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '600',
  },
});
