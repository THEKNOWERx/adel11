import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme, AppHeader, BottomNavigation } from '@med-rescue/ui-components';
import { useAuth } from '../../src/auth/AuthContext';

export default function ProfileScreen() {
  const { t, isRTL } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      t('تسجيل الخروج', 'Sign Out'),
      t('هل أنت متأكد من رغبتك في تسجيل الخروج؟', 'Are you sure you want to sign out?'),
      [
        { text: t('إلغاء', 'Cancel'), style: 'cancel' },
        {
          text: t('تسجيل الخروج', 'Sign Out'),
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ],
    );
  };

  const navItems = [
    { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home', iconName: 'home' },
    {
      id: 'emergency',
      labelAr: 'طوارئ',
      labelEn: 'Emergency',
      iconName: 'alert',
      isEmergencySos: true,
    },
    { id: 'map', labelAr: 'الخريطة', labelEn: 'Map', iconName: 'map' },
    { id: 'firstAid', labelAr: 'الإسعافات', labelEn: 'First Aid', iconName: 'heart' },
    { id: 'profile', labelAr: 'حسابي', labelEn: 'Profile', iconName: 'user' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="الملف الشخصي"
        titleEn="Citizen Profile"
        subtitleAr="إدارة الحساب والهوية الطبية وإعدادات الخصوصية"
        subtitleEn="Account, Medical ID & Privacy Settings"
        showCall911
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { direction: isRTL ? 'rtl' : 'ltr' }]}
        showsVerticalScrollIndicator={false}
      >
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{user?.fullName ? user.fullName.charAt(0) : '👤'}</Text>
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {user?.fullName || t('مواطن زائر', 'Guest Citizen')}
            </Text>
            <Text style={styles.userPhone}>
              {user?.phoneNumber || t('لم يتم تسجيل الدخول بعد', 'Not logged in')}
            </Text>
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.statusBadge,
                  isAuthenticated ? styles.verifiedBadge : styles.guestBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    isAuthenticated ? styles.verifiedText : styles.guestText,
                  ]}
                >
                  {isAuthenticated ? t('✓ هاتف موثق', '✓ Verified Phone') : t('حساب زائر', 'Guest')}
                </Text>
              </View>
            </View>
          </View>

          {!isAuthenticated && (
            <TouchableOpacity style={styles.loginPill} onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.loginPillText}>{t('دخول', 'Login')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Section 1: Emergency & Medical Shortcuts */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>
            {t('الملف الطبي والطوارئ', 'Medical & Emergency')}
          </Text>

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/emergency-info')}>
            <Text style={styles.menuIcon}>🩸</Text>
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuItemTitle}>
                {t('الهوية الطبية للطوارئ (Medical ID)', 'Emergency Medical ID')}
              </Text>
              <Text style={styles.menuItemSubtitle}>
                {t(
                  'فصيلة الدم، الحساسية، والأمراض المزمنة',
                  'Blood type, allergies, chronic conditions',
                )}
              </Text>
            </View>
            <Text style={styles.menuArrow}>{isRTL ? '◀' : '▶'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/emergency-contacts')}
          >
            <Text style={styles.menuIcon}>📞</Text>
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuItemTitle}>
                {t('جهات اتصال الطوارئ', 'Emergency Contacts')}
              </Text>
              <Text style={styles.menuItemSubtitle}>
                {t(
                  'الأقارب الذين يتم إشعارهم عند استغاثة SOS',
                  'Next of kin notified on SOS trigger',
                )}
              </Text>
            </View>
            <Text style={styles.menuArrow}>{isRTL ? '◀' : '▶'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/notifications')}>
            <Text style={styles.menuIcon}>🔔</Text>
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuItemTitle}>
                {t('الإنذارات والإشعارات', 'Alerts & Notifications')}
              </Text>
              <Text style={styles.menuItemSubtitle}>
                {t('تحذيرات الدفاع المدني وبلاغات الطوارئ', 'Civil defense warnings and updates')}
              </Text>
            </View>
            <Text style={styles.menuArrow}>{isRTL ? '◀' : '▶'}</Text>
          </TouchableOpacity>
        </View>

        {/* Section 2: Preferences & Settings */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>{t('الإعدادات والخصوصية', 'Settings & Privacy')}</Text>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/language-selection')}
          >
            <Text style={styles.menuIcon}>🌐</Text>
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuItemTitle}>{t('لغة التطبيق', 'App Language')}</Text>
              <Text style={styles.menuItemSubtitle}>
                {isRTL ? 'العربية (الأردن)' : 'English (US)'}
              </Text>
            </View>
            <Text style={styles.menuArrow}>{isRTL ? '◀' : '▶'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/privacy-settings')}
          >
            <Text style={styles.menuIcon}>🔒</Text>
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuItemTitle}>
                {t('إعدادات الخصوصية وحماية البيانات', 'Privacy & Data Protection')}
              </Text>
              <Text style={styles.menuItemSubtitle}>
                {t('إدارة مشاركة الموقع وحذف البيانات', 'Manage GPS sharing and data consent')}
              </Text>
            </View>
            <Text style={styles.menuArrow}>{isRTL ? '◀' : '▶'}</Text>
          </TouchableOpacity>
        </View>

        {/* Logout or Login Button */}
        {isAuthenticated && (
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>
              {t('تسجيل الخروج من الحساب', 'Sign Out of Account')}
            </Text>
          </TouchableOpacity>
        )}

        {/* Version Footnote */}
        <Text style={styles.versionFootnote}>
          MED-RESCUE Jordan Citizen v1.0.0 (Build 2026.11) • Hashemite Kingdom of Jordan
        </Text>
      </ScrollView>

      {/* Bottom Navigation */}
      <BottomNavigation
        items={navItems}
        activeTabId="profile"
        onSelectTab={(id) => {
          if (id === 'home') router.push('/(tabs)');
          else if (id === 'map') router.push('/(tabs)/map');
          else if (id === 'firstAid') router.push('/(tabs)/first-aid');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A2540',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 96,
    backgroundColor: '#F8FAFC',
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0A2540',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
  },
  verifiedBadge: {
    backgroundColor: '#ECFDF5',
  },
  verifiedText: {
    color: '#065F46',
    fontWeight: '700',
    fontSize: 11,
  },
  guestBadge: {
    backgroundColor: '#F1F5F9',
  },
  guestText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 11,
  },
  loginPill: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  loginPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  menuSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
    paddingHorizontal: 16,
    paddingVertical: 8,
    textTransform: 'uppercase',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 14,
  },
  menuIcon: {
    fontSize: 22,
  },
  menuTextWrap: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  menuItemSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  menuArrow: {
    fontSize: 12,
    color: '#94A3B8',
  },
  logoutButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#EF4444',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 10,
  },
  logoutButtonText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 14,
  },
  versionFootnote: {
    textAlign: 'center',
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 12,
  },
});
