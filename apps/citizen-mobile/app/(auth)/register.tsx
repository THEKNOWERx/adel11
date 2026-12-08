import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme, PrimaryButton, AppHeader } from '@med-rescue/ui-components';
import { useAuth } from '../../src/auth/AuthContext';
import { CitizenRegistrationSchema } from '../../src/validation/authSchemas';

export default function RegisterScreen() {
  const { t, isRTL } = useTheme();
  const { requestOtp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    setErrors({});

    const result = CitizenRegistrationSchema.safeParse({
      fullName,
      phoneNumber,
      nationalId: nationalId || undefined,
      agreeToTerms,
    });

    if (!result.success) {
      const errMap: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0]?.toString() || 'general';
        errMap[field] = err.message;
      });
      setErrors(errMap);
      return;
    }

    setIsLoading(true);
    try {
      const otpRes = await requestOtp(phoneNumber);
      if (otpRes.success) {
        router.push({
          pathname: '/(auth)/otp-verify',
          params: { phoneNumber, fullName, isRegistration: 'true' },
        });
      } else {
        setErrors({ general: otpRes.message });
      }
    } catch {
      setErrors({ general: 'تعذر الاتصال بالخادم. في حالات الطوارئ يرجى الاتصال بـ 911' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="إنشاء حساب جديد"
        titleEn="Create Citizen Account"
        subtitleAr="المنصة الوطنية للإسعاف والطوارئ"
        subtitleEn="Emergency Medical Platform"
        onBack={() => router.back()}
        showCall911
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={[styles.cardTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
              {t('بيانات التسجيل الأساسية', 'Basic Citizen Information')}
            </Text>

            {errors['general'] && (
              <View style={styles.generalErrorBox}>
                <Text style={styles.generalErrorText}>{errors['general']}</Text>
              </View>
            )}

            {/* Full Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { textAlign: isRTL ? 'right' : 'left' }]}>
                {t('الاسم الكامل (رباعي)', 'Full Name')}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  errors['fullName'] ? styles.inputError : null,
                  { textAlign: isRTL ? 'right' : 'left' },
                ]}
                placeholder={t('مثال: أحمد محمد علي السعيد', 'e.g. Ahmad Mohammad Al-Saeed')}
                value={fullName}
                onChangeText={setFullName}
              />
              {errors['fullName'] && <Text style={styles.errorText}>{errors['fullName']}</Text>}
            </View>

            {/* Phone Number */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { textAlign: isRTL ? 'right' : 'left' }]}>
                {t('رقم الهاتف الخلوي الأردني', 'Jordan Mobile Phone Number')}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  errors['phoneNumber'] ? styles.inputError : null,
                  { textAlign: isRTL ? 'right' : 'left' },
                ]}
                placeholder="07XXXXXXXX"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
              />
              {errors['phoneNumber'] && (
                <Text style={styles.errorText}>{errors['phoneNumber']}</Text>
              )}
            </View>

            {/* National ID (Optional) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { textAlign: isRTL ? 'right' : 'left' }]}>
                {t('الرقم الوطني الأردني (اختياري لربط السجل الصحي)', 'National ID (Optional)')}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  errors['nationalId'] ? styles.inputError : null,
                  { textAlign: isRTL ? 'right' : 'left' },
                ]}
                placeholder="10 أرقام / 10 digits"
                keyboardType="number-pad"
                maxLength={10}
                value={nationalId}
                onChangeText={setNationalId}
              />
              {errors['nationalId'] && <Text style={styles.errorText}>{errors['nationalId']}</Text>}
            </View>

            {/* Consent Checkbox */}
            <TouchableOpacity
              style={[styles.checkboxRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              onPress={() => setAgreeToTerms(!agreeToTerms)}
            >
              <View style={[styles.checkboxBox, agreeToTerms && styles.checkedBox]}>
                {agreeToTerms && <Text style={styles.checkMark}>✓</Text>}
              </View>
              <Text style={[styles.checkboxLabel, { textAlign: isRTL ? 'right' : 'left' }]}>
                {t(
                  'أوافق على شروط الاستخدام وسياسة حماية البيانات الطبية وتبادل الموقع الجغرافي عند إرسال طلب نجدة طارئة.',
                  'I agree to terms of use, healthcare data privacy, and GPS sharing during active emergency SOS dispatch.',
                )}
              </Text>
            </TouchableOpacity>
            {errors['agreeToTerms'] && (
              <Text style={styles.errorText}>{errors['agreeToTerms']}</Text>
            )}

            {/* Submit Button */}
            <View style={styles.submitContainer}>
              <PrimaryButton
                titleAr="متابعة والتحقق من الهاتف"
                titleEn="Continue to Phone Verification"
                onPress={handleRegister}
                isLoading={isLoading}
              />
            </View>
          </View>

          {/* Quick link to login */}
          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>
              {t('لديك حساب بالفعل؟', 'Already have an account?')}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.loginLink}>{t(' تسجيل الدخول', ' Sign In')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 20,
  },
  generalErrorBox: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  generalErrorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    height: 52,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  inputError: {
    borderColor: '#DC2626',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  checkboxRow: {
    alignItems: 'flex-start',
    marginVertical: 16,
    gap: 12,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0A2540',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkedBox: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  checkMark: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  submitContainer: {
    marginTop: 8,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  loginPrompt: {
    fontSize: 14,
    color: '#64748B',
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
  },
});
