import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  useTheme,
  AppHeader,
  StatusBadge,
  SecondaryButton,
  ConfirmationDialog,
} from '@med-rescue/ui-components';
import { useResponderAuth } from '../../src/auth/ResponderAuthContext';

export default function ResponderProfileScreen() {
  const router = useRouter();
  const { t, isRTL, toggleLocale } = useTheme();
  const { profile, logout } = useResponderAuth();

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="الملف المهني للاستجابة"
        titleEn="Responder Professional Profile"
        subtitleAr="بيانات الاعتماد السريري والتراخيص النقابية"
        subtitleEn="Clinical credentials & syndicate licenses"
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
        {/* Profile Identity Card */}
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>🚑</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.nameText}>
                {profile ? `${profile.firstName} ${profile.lastName}` : 'مسعف ميداني معتمد'}
              </Text>
              <Text style={styles.professionText}>
                {profile?.profession === 'PARAMEDIC'
                  ? 'مسعف طوارئ متقدم (Paramedic)'
                  : 'كوادر طبية معتمدة'}
              </Text>
            </View>
            <StatusBadge
              value={profile?.verificationStatus || 'VERIFIED'}
              labelAr={profile?.verificationStatus === 'VERIFIED' ? 'معتمد' : 'معلق'}
              labelEn={profile?.verificationStatus === 'VERIFIED' ? 'Verified' : 'Suspended'}
              type="custom"
              customColor={profile?.verificationStatus === 'VERIFIED' ? '#0F766E' : '#B71C1C'}
            />
          </View>

          <View style={styles.infoDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('الرقم الوطني المشفر:', 'Masked National ID:')}</Text>
            <Text style={styles.infoValue}>{profile?.nationalIdMasked || '******3492'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('رقم ترخيص النقابة:', 'Syndicate License:')}</Text>
            <Text style={[styles.infoValue, { color: '#38BDF8', fontWeight: '700' }]}>
              {profile?.licenseNumber || 'JMA-EMT-2026-9921'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('الجهة التابع لها:', 'Organization:')}</Text>
            <Text style={styles.infoValue}>
              {profile?.organizationNameAr || 'وزارة الصحة الأردنية - مديرية الإسعاف'}
            </Text>
          </View>
        </View>

        {/* Credentials & Certifications */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('الشهادات الطارئة والتراخيص السارية', 'Active Clinical Certifications')}
          </Text>

          <View style={styles.credItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.credTitle}>BLS / ACLS Basic Life Support</Text>
              <Text style={styles.credSub}>
                نقابة الأطباء الأردنية • Jordan Medical Association
              </Text>
              <Text style={styles.credExpiry}>صالحة حتى: 2027-01-15</Text>
            </View>
            <StatusBadge
              value="ACTIVE"
              labelAr="ساري"
              labelEn="Valid"
              type="custom"
              customColor="#0F766E"
            />
          </View>

          <View style={[styles.credItem, { marginTop: 10 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.credTitle}>PHTLS Pre-Hospital Trauma Life Support</Text>
              <Text style={styles.credSub}>مديرية الدفاع المدني • Jordan Civil Defense</Text>
              <Text style={styles.credExpiry}>صالحة حتى: 2026-12-31</Text>
            </View>
            <StatusBadge
              value="ACTIVE"
              labelAr="ساري"
              labelEn="Valid"
              type="custom"
              customColor="#0F766E"
            />
          </View>
        </View>

        {/* Quick Settings Shortcuts */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('إعدادات الحساب والأمان', 'Security & Shift Settings')}
          </Text>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => router.push('/security-settings')}
          >
            <Text style={styles.menuText}>
              🛡️ {t('إعدادات الأمان وجلسات الأجهزة', 'Security & Device Sessions')}
            </Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/availability')}>
            <Text style={styles.menuText}>
              📍 {t('إعدادات الجاهزية ونطاق التغطية', 'Duty Readiness & Radius')}
            </Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Logout Button */}
        <View style={{ marginTop: 10 }}>
          <SecondaryButton
            titleAr="تسجيل الخروج وإنهاء المناوبة"
            titleEn="Logout & End Duty Shift"
            onPress={() => setShowLogoutModal(true)}
          />
        </View>
      </ScrollView>

      {/* Logout Confirmation */}
      <ConfirmationDialog
        visible={showLogoutModal}
        titleAr="تأكيد تسجيل الخروج"
        titleEn="Confirm Logout"
        messageAr="هل أنت متأكد من تسجيل الخروج؟ سيتم إيقاف تتبع الموقع وإلغاء اتصالك بغرفة العمليات."
        messageEn="Are you sure? You will be put off-duty and disconnected from emergency dispatch."
        confirmTitleAr="نعم، تسجيل الخروج"
        confirmTitleEn="Yes, Logout"
        cancelTitleAr="إلغاء"
        cancelTitleEn="Cancel"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutModal(false)}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 24,
  },
  nameText: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  professionText: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  infoLabel: {
    color: '#94A3B8',
    fontSize: 13,
  },
  infoValue: {
    color: '#E2E8F0',
    fontSize: 13,
  },
  sectionHeader: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  credItem: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  credTitle: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
  },
  credSub: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  credExpiry: {
    color: '#38BDF8',
    fontSize: 11,
    marginTop: 4,
  },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  menuText: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '600',
  },
  chevron: {
    color: '#64748B',
    fontSize: 18,
  },
});
