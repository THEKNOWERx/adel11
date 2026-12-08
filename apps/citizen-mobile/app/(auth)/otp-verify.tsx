import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme, PrimaryButton, AppHeader } from '@med-rescue/ui-components';
import { useAuth } from '../../src/auth/AuthContext';
import { OtpSchema } from '../../src/validation/authSchemas';
import { callEmergencyCivilDefense } from '../../src/services/phoneDialer';

export default function OtpVerifyScreen() {
  const { t, isRTL } = useTheme();
  const { verifyOtp, requestOtp } = useAuth();
  const params = useLocalSearchParams<{ phoneNumber?: string; fullName?: string }>();
  const phoneNumber = params.phoneNumber || '07XXXXXXXX';

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(60);

  useEffect(() => {
    if (secondsRemaining <= 0) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsRemaining]);

  const handleVerify = async () => {
    setError(null);

    const validation = OtpSchema.safeParse(code);
    if (!validation.success) {
      setError(validation.error.errors[0]?.message || 'رمز التحقق غير صالح');
      return;
    }

    setIsLoading(true);
    try {
      const result = await verifyOtp(phoneNumber, code);
      if (result.success) {
        router.replace('/(tabs)');
      } else {
        setError(result.error || 'رمز التحقق غير صالح أو منتهي الصلاحية');
      }
    } catch {
      setError('تعذر التحقق من الخادم. في الحالات الحرجة اتصل بـ 911 فوراً.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (secondsRemaining > 0) return;
    setError(null);
    const res = await requestOtp(phoneNumber);
    if (res.success) {
      setSecondsRemaining(60);
    } else {
      setError(res.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="تأكيد رمز التحقق"
        titleEn="Verify SMS Code"
        subtitleAr="أدخل الرمز السري المرسل لهاتفك"
        subtitleEn="Enter the 6-digit verification code"
        onBack={() => router.back()}
        showCall911
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.content}
      >
        <View style={styles.card}>
          <Text style={[styles.title, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('تم إرسال رمز التحقق', 'Verification Code Sent')}
          </Text>

          <Text style={[styles.subtitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t(
              'أرسلنا رمز التحقق المكون من 6 أرقام إلى رقم هاتفك:',
              'We sent a 6-digit code to your phone:',
            )}
          </Text>
          <Text style={[styles.phoneHighlight, { textAlign: isRTL ? 'right' : 'left' }]}>
            {phoneNumber}
          </Text>

          {/* OTP Input Field */}
          <View style={styles.otpInputContainer}>
            <TextInput
              style={[styles.otpInput, error ? styles.inputError : null]}
              placeholder="••••••"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={6}
              value={code}
              onChangeText={(val) => {
                setCode(val);
                if (error) setError(null);
              }}
              autoFocus
            />
          </View>

          {error && <Text style={styles.errorText}>{error}</Text>}

          {/* Verify Button */}
          <View style={styles.buttonContainer}>
            <PrimaryButton
              titleAr="تأكيد ومتابعة"
              titleEn="Confirm & Continue"
              onPress={handleVerify}
              isLoading={isLoading}
            />
          </View>

          {/* Resend Section */}
          <View style={styles.resendRow}>
            {secondsRemaining > 0 ? (
              <Text style={styles.timerText}>
                {t(
                  `إعادة الإرسال بعد ${secondsRemaining} ثانية`,
                  `Resend available in ${secondsRemaining}s`,
                )}
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResend}>
                <Text style={styles.resendLink}>
                  {t('لم يصلك الرمز؟ إعادة إرسال رمز جديد', "Didn't receive code? Resend SMS")}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Emergency Backup */}
        <TouchableOpacity style={styles.emergencyBar} onPress={callEmergencyCivilDefense}>
          <Text style={styles.emergencyText}>
            🚨{' '}
            {t(
              'في الحالات الإسعافية الطارئة اتصل فوراً بـ 911',
              'Emergency? Dial 911 directly without waiting',
            )}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
  },
  phoneHighlight: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0A2540',
    marginVertical: 8,
  },
  otpInputContainer: {
    marginVertical: 20,
    alignItems: 'center',
  },
  otpInput: {
    width: '100%',
    height: 60,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 12,
    color: '#0A2540',
    backgroundColor: '#F8FAFC',
  },
  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  buttonContainer: {
    marginTop: 8,
  },
  resendRow: {
    marginTop: 20,
    alignItems: 'center',
  },
  timerText: {
    fontSize: 13,
    color: '#64748B',
  },
  resendLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
  },
  emergencyBar: {
    backgroundColor: '#FEE2E2',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  emergencyText: {
    color: '#D32F2F',
    fontWeight: '700',
    fontSize: 13,
  },
});
