import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from '@med-rescue/ui-components';
import { useResponderAuth } from '../src/auth/ResponderAuthContext';
import { DutyLocationService } from '../src/services/dutyLocationService';

const RADIUS_OPTIONS = [
  { labelAr: '1 كم (استجابة راجلة / سريعة)', labelEn: '1 km (Walking / Quick)', value: 1000 },
  { labelAr: '3 كم (استجابة دراجة نارية)', labelEn: '3 km (Motorcycle)', value: 3000 },
  { labelAr: '5 كم (النطاق القياسي للمدينة)', labelEn: '5 km (Standard Urban)', value: 5000 },
  { labelAr: '10 كم (مناطق المحافظات)', labelEn: '10 km (Governorate)', value: 10000 },
  { labelAr: '15 كم (طوارئ الطرق السريعة)', labelEn: '15 km (Highway / Rural)', value: 15000 },
];

export default function ResponderAvailabilityScreen() {
  const router = useRouter();
  const { tokens, t, isRTL, toggleLocale } = useTheme();
  const { isOnDuty, toggleDuty, profile } = useResponderAuth();

  const [selectedRadius, setSelectedRadius] = useState(profile?.operatingRadiusMeters || 5000);
  const [gpsConsent, setGpsConsent] = useState(true);

  const handleToggleDuty = async (val: boolean) => {
    await toggleDuty(val);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="إدارة الجاهزية والمناوبة"
        titleEn="Duty Readiness & Shift"
        subtitleAr="التحكم في نطاق التغطية الإسعافية وتتبع الموقع"
        subtitleEn="Emergency coverage radius & GPS controls"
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
        contentContainerStyle={[
          styles.scrollContent,
          { direction: isRTL ? 'rtl' : 'ltr' },
        ]}
      >
        {/* Duty Status Switcher Card */}
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>
                {t('حالة الجاهزية الميدانية (On Duty)', 'Field Duty Readiness')}
              </Text>
              <Text style={styles.cardSubtitle}>
                {isOnDuty
                  ? t('أنت متاح لتلقي نداءات الحالات الإسعافية الطارئة في محيطك', 'Available to receive urgent emergency dispatches')
                  : t('خارج الخدمة - تم إيقاف استقبال البلاغات وإيقاف تتبع الموقع', 'Off duty - dispatches and GPS telemetry paused')}
              </Text>
            </View>
            <Switch
              value={isOnDuty}
              onValueChange={handleToggleDuty}
              trackColor={{ false: '#334155', true: '#10B981' }}
              thumbColor={isOnDuty ? '#FFFFFF' : '#94A3B8'}
            />
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>
              {t('الوضع العملياتي الحالي:', 'Current Status:')}
            </Text>
            <StatusBadge
              status={isOnDuty ? 'ON_DUTY' : 'OFF_DUTY'}
              labelAr={isOnDuty ? 'في الخدمة (متاح)' : 'خارج الخدمة'}
              labelEn={isOnDuty ? 'On Duty' : 'Off Duty'}
              variant={isOnDuty ? 'success' : 'neutral'}
            />
          </View>
        </View>

        {/* Operating Radius Selector */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {t('نطاق التغطية الجغرافية للاستجابة', 'Operational Response Radius')}
          </Text>
          <Text style={styles.cardSubtitle}>
            {t(
              'يحدد هذا النطاق أقصى مسافة جغرافية لاستقبال البلاغات المسندة من مركز القيادة والسيطرة',
              'Defines the maximum radius for receiving dispatches from command control'
            )}
          </Text>

          <View style={{ marginTop: 14, gap: 8 }}>
            {RADIUS_OPTIONS.map((opt) => {
              const isSelected = selectedRadius === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.radiusOption,
                    isSelected && styles.radiusOptionSelected,
                  ]}
                  onPress={() => setSelectedRadius(opt.value)}
                >
                  <Text
                    style={[
                      styles.radiusOptionText,
                      isSelected && styles.radiusOptionTextSelected,
                    ]}
                  >
                    {t(opt.labelAr, opt.labelEn)}
                  </Text>
                  {isSelected && <Text style={styles.checkIcon}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* GPS Duty-Tracking Privacy Compliance Box */}
        <View style={styles.privacyCard}>
          <Text style={styles.privacyTitle}>
            {t('🔒 سياسة تتبع الموقع بموجب قانون حماية البيانات الأردني', '🔒 GPS Policy under Jordan PDPL')}
          </Text>
          <Text style={styles.privacyBody}>
            {t(
              '1. لا يتم تتبع موقعك الجغرافي مطلقاً أثناء وجودك في وضع (خارج الخدمة).\n' +
                '2. يتم إرسال الإحداثيات فقط عند قبول مهمة إسعافية نشطة لتوجيهك وإرشاد غرفة العمليات.\n' +
                '3. تخضع سجلات التتبع للحذف الآلي خلال 24 ساعة وفقاً لسياسة الخصوصية الطبية الوطنية.',
              '1. Location is never tracked while Off Duty.\n' +
                '2. Coordinates are transmitted only during active emergency assignments.\n' +
                '3. Telemetry records are purged after 24 hours under Jordan PDPL regulations.'
            )}
          </Text>
        </View>

        <View style={{ marginTop: 20 }}>
          <PrimaryButton
            labelAr="حفظ إعدادات المناوبة"
            labelEn="Save Shift Settings"
            onPress={() => router.back()}
          />
        </View>
      </ScrollView>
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  statusRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabel: {
    color: '#CBD5E1',
    fontSize: 13,
  },
  radiusOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
  },
  radiusOptionSelected: {
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
  },
  radiusOptionText: {
    color: '#CBD5E1',
    fontSize: 14,
  },
  radiusOptionTextSelected: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  checkIcon: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 16,
  },
  privacyCard: {
    backgroundColor: 'rgba(15, 39, 68, 0.6)',
    borderColor: '#1E3A8A',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  privacyTitle: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  privacyBody: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
});
