import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  useTheme,
  AppHeader,
  SecondaryButton,
  StatusBadge,
  ConfirmationDialog,
} from '@med-rescue/ui-components';
import { useResponderAuth } from '../src/auth/ResponderAuthContext';

export default function ResponderSecuritySettingsScreen() {
  const router = useRouter();
  const { t, isRTL, toggleLocale } = useTheme();
  const { isBiometricLockEnabled, toggleBiometrics, logout } = useResponderAuth();

  const [screenShieldEnabled, setScreenShieldEnabled] = useState(true);
  const [showRevokeModal, setShowRevokeModal] = useState(false);

  const handleRevokeAllSessions = async () => {
    setShowRevokeModal(false);
    await logout();
    Alert.alert(
      t('تم إنهاء جميع الجلسات النشطة', 'All Sessions Revoked'),
      t('تم تسجيل الخروج من كافة الأجهزة المسجلة.', 'Logged out from all active devices.'),
    );
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="إعدادات الأمان وجلسات الأجهزة"
        titleEn="Security & Device Sessions"
        subtitleAr="حماية بيانات الاستجابة الطارئة وجلسات العمل الميداني"
        subtitleEn="Field session protection & device security"
        showBack
        onBackPress={() => router.back()}
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { direction: isRTL ? 'rtl' : 'ltr' }]}
      >
        {/* Device Lock & Biometrics */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('المصادقة البيومترية وقفل التطبيق', 'Biometrics & App Lock')}
          </Text>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>
                {t(
                  'القفل البيومتري (بصمة الإصبع / الوجه)',
                  'Biometric Lock (FaceID / Fingerprint)',
                )}
              </Text>
              <Text style={styles.itemSub}>
                {t(
                  'المطالبة بالتحقق البيومتري عند فتح التطبيق أو العودة إليه من الخلفية',
                  'Require biometric check upon app foregrounding',
                )}
              </Text>
            </View>
            <Switch
              value={isBiometricLockEnabled}
              onValueChange={toggleBiometrics}
              trackColor={{ false: '#334155', true: '#10B981' }}
              thumbColor={isBiometricLockEnabled ? '#FFFFFF' : '#94A3B8'}
            />
          </View>

          <View
            style={[
              styles.switchRow,
              { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#1E293B' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>
                {t('حماية الشاشة من الالتقاط (Screen Shield)', 'Screen Capture Protection')}
              </Text>
              <Text style={styles.itemSub}>
                {t(
                  'منع لقطات الشاشة لحماية خصوصية بيانات المصابين ومواقع البلاغات',
                  'Prevent screenshots to protect casualty privacy',
                )}
              </Text>
            </View>
            <Switch
              value={screenShieldEnabled}
              onValueChange={setScreenShieldEnabled}
              trackColor={{ false: '#334155', true: '#10B981' }}
              thumbColor={screenShieldEnabled ? '#FFFFFF' : '#94A3B8'}
            />
          </View>
        </View>

        {/* Active Sessions */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('الجلسات النشطة والأجهزة المصرح بها', 'Active Device Sessions')}
          </Text>

          <View style={styles.sessionItem}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.deviceTitle}>Samsung Galaxy XCover 6 Pro (ميداني)</Text>
                <StatusBadge
                  value="ACTIVE"
                  labelAr="الجهاز الحالي"
                  labelEn="Current"
                  type="custom"
                  customColor="#0F766E"
                />
              </View>
              <Text style={styles.sessionSub}>Amman, Jordan • IP: 212.35.**.** • قبل دقيقة</Text>
            </View>
          </View>

          <View style={{ marginTop: 16 }}>
            <SecondaryButton
              titleAr="إنهاء الجلسات على كافة الأجهزة الأخرى"
              titleEn="Revoke All Other Sessions"
              onPress={() => setShowRevokeModal(true)}
            />
          </View>
        </View>

        {/* Data Retention & Purge Compliance Box */}
        <View style={styles.complianceCard}>
          <Text style={styles.complianceTitle}>
            {t(
              '🔒 سياسة إتلاف وحذف البيانات (قانون حماية البيانات الأردني)',
              '🔒 Data Purge Policy (Jordan PDPL)',
            )}
          </Text>
          <Text style={styles.complianceBody}>
            {t(
              '1. يتم تشفير رموز المصادقة عبر التخزين الآمن في العتاد (Hardware Secure Enclave).\n' +
                '2. يتم الحذف النهائي لسجلات التتبع الجغرافي للمسعف تلقائياً بعد مرور 24 ساعة من اكتمال المهمة.\n' +
                '3. في حال فقدان الجهاز، يمكن للمشرف السريري تعليق الحساب عن بعد وحذف الجلسات فوراً.',
              '1. Tokens are encrypted inside Hardware Secure Enclave.\n' +
                '2. Location telemetry is automatically purged after 24 hours.\n' +
                '3. Supervisors can remotely suspend accounts and revoke tokens instantly.',
            )}
          </Text>
        </View>
      </ScrollView>

      {/* Revocation Confirmation Dialog */}
      <ConfirmationDialog
        visible={showRevokeModal}
        titleAr="تأكيد إنهاء الجلسات"
        titleEn="Confirm Session Revocation"
        messageAr="هل أنت متأكد من إنهاء كافة الجلسات النشطة؟ سيتطلب ذلك تسجيل الدخول مجدداً."
        messageEn="Are you sure you want to revoke all active sessions? You will need to log in again."
        confirmTitleAr="إنهاء الجلسات"
        confirmTitleEn="Revoke Sessions"
        cancelTitleAr="إلغاء"
        cancelTitleEn="Cancel"
        onConfirm={handleRevokeAllSessions}
        onCancel={() => setShowRevokeModal(false)}
        isDestructive
      />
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
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  sectionHeader: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemTitle: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  itemSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  sessionItem: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  deviceTitle: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
  },
  sessionSub: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 4,
  },
  complianceCard: {
    backgroundColor: 'rgba(15, 39, 68, 0.6)',
    borderColor: '#1E3A8A',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  complianceTitle: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  complianceBody: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
});
