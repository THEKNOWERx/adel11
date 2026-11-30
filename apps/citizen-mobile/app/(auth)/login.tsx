import React, { useState } from 'react';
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
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme, PrimaryButton, AppHeader } from '@med-rescue/ui-components';
import { useAuth } from '../../src/auth/AuthContext';
import { JordanPhoneSchema } from '../../src/validation/authSchemas';
import { callEmergencyCivilDefense } from '../../src/services/phoneDialer';

export default function LoginScreen() {
  const { tokens, t, isRTL } = useTheme();
  const { requestOtp } = useAuth();

  const [phone, setPhone] = useState('0790123456');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendOtp = async () => {
    setPhoneError(null);

    // Validate using Zod
    const validation = JordanPhoneSchema.safeParse(phone);
    if (!validation.success) {
      setPhoneError(validation.error.errors[0]?.message || 'رقم هاتف غير صالح');
      return;
    }

    setIsLoading(true);
    try {
      const result = await requestOtp(phone);
      if (result.success) {
        Alert.alert(
          'رمز التحقق السري (OTP)',
          result.message,
          [
            {
              text: 'متابعة',
              onPress: () => {
                router.push({
                  pathname: '/(auth)/otp-verify',
                  params: { phoneNumber: phone },
                });
              },
            },
          ]
        );
      } else {
        setPhoneError(result.message);
      }
    } catch {
      setPhoneError('حدث خطأ في الاتصال بالخادم. في حالات الخطر اتصل بـ 911.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="تسجيل الدخول"
        titleEn="Citizen Login"
        subtitleAr="المنصة الوطنية للإسعاف والطوارئ"
        subtitleEn="Emergency Medical Platform"
        showCall911
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <View style={styles.formCard}>
          <Text style={[styles.welcomeTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('أهلاً بك في ميد-ريسكيو', 'Welcome to MED-RESCUE')}
          </Text>
          <Text style={[styles.welcomeSubtext, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t(
              'أدخل رقم هاتفك الأردني لاستلام رمز التحقق السري (OTP)',
              'Enter your Jordanian mobile number to receive your verification code (OTP)'
            )}
          </Text>

          {/* Phone Input with +962 Badge */}
          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>
              {t('رقم الهاتف الخلوي', 'Mobile Phone Number')}
            </Text>

            <View style={[styles.phoneRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={styles.prefixBox}>
                <Text style={styles.flagIcon}>🇯🇴</Text>
                <Text style={styles.prefixText}>+962</Text>
              </View>

              <TextInput
                style={[
                  styles.phoneInput,
                  phoneError ? styles.inputErrorBorder : null,
                  { textAlign: isRTL ? 'right' : 'left' },
                ]}
                placeholder="07XXXXXXXX"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={(val) => {
                  setPhone(val);
                  if (phoneError) setPhoneError(null);
                }}
                maxLength={14}
              />
            </View>

            {phoneError && <Text style={styles.errorText}>{phoneError}</Text>}
          </View>

          {/* Request OTP Button */}
          <View style={styles.submitSection}>
            <PrimaryButton
              titleAr="إرسال رمز التحقق (SMS)"
              titleEn="Send Verification Code (SMS)"
              onPress={handleSendOtp}
              isLoading={isLoading}
            />
          </View>

          {/* Link to Register */}
          <View style={styles.linkRow}>
            <Text style={styles.linkSubtext}>
              {t('ليس لديك حساب بعد؟', "Don't have an account?")}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.registerLink}>
                {t(' إنشاء حساب جديد', ' Register')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Guest Access: Never block emergency care on login */}
          <TouchableOpacity
            style={styles.guestButton}
            onPress={() => router.replace('/(tabs)')}
          >
            <Text style={styles.guestButtonText}>
              🚪 {t('الدخول الفوري كزائر (بدون تسجيل دخول)', 'Instant Guest Access (No Login Required)')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Life-Safety Emergency Notice */}
        <TouchableOpacity
          style={styles.civilDefenseBar}
          onPress={callEmergencyCivilDefense}
        >
          <Text style={styles.civilDefenseText}>
            🚨 {t('في الحالات الإسعافية الحرجة: اتصل بـ 911 فوراً', 'For Life-Threatening Emergencies: Dial 911 Directly')}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080D1A',
  },
  keyboardView: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  formCard: {
    backgroundColor: '#0E1726',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  welcomeSubtext: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 20,
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 8,
  },
  phoneRow: {
    alignItems: 'center',
    gap: 8,
  },
  prefixBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#080D1A',
    paddingHorizontal: 12,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#1E293B',
    gap: 6,
  },
  flagIcon: {
    fontSize: 18,
  },
  prefixText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#00E5FF',
  },
  phoneInput: {
    flex: 1,
    height: 56,
    backgroundColor: '#080D1A',
    borderWidth: 1.5,
    borderColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  inputErrorBorder: {
    borderColor: '#DC2626',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 6,
    fontWeight: '500',
  },
  submitSection: {
    marginTop: 8,
    marginBottom: 16,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 12,
  },
  linkSubtext: {
    fontSize: 14,
    color: '#64748B',
  },
  registerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00E5FF',
  },
  guestButton: {
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#080D1A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#00E5FF',
    marginTop: 6,
  },
  guestButtonText: {
    fontSize: 14,
    color: '#00E5FF',
    fontWeight: '700',
  },
  civilDefenseBar: {
    backgroundColor: 'rgba(255, 42, 85, 0.15)',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 42, 85, 0.4)',
  },
  civilDefenseText: {
    color: '#FF2A55',
    fontWeight: '700',
    fontSize: 13,
  },
});
