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
  IncidentCard,
  StatusBadge,
  NetworkStatusIndicator,
  PrimaryButton,
} from '@med-rescue/ui-components';
import { useResponderAuth } from '../../src/auth/ResponderAuthContext';
import { SAMPLE_ASSIGNED_INCIDENTS } from '../../src/data/responderDispatches';
import { DutyLocationService } from '../../src/services/dutyLocationService';
import { IncomingRideOffer } from '../../src/components/IncomingRideOffer';

export default function ResponderDashboardScreen() {
  const router = useRouter();
  const { t, isRTL, toggleLocale } = useTheme();
  const { profile, isOnDuty, toggleDuty } = useResponderAuth();

  const [activeIncidents] = useState(
    SAMPLE_ASSIGNED_INCIDENTS.filter((i) => i.status !== 'COMPLETED'),
  );

  const activeRun = activeIncidents.find(
    (i) =>
      i.status === 'ACCEPTED' ||
      i.status === 'EN_ROUTE' ||
      i.status === 'ARRIVED' ||
      i.status === 'IN_PROGRESS',
  );
  const urgentDispatch = activeIncidents.find((i) => i.status === 'ASSIGNED');

  const trackingState = DutyLocationService.getCurrentState();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      {/* 1. App Header with 911 Call Safety */}
      <AppHeader
        titleAr="لوحة تحكم المستجيب الميداني"
        titleEn="Responder Command Board"
        subtitleAr={
          isOnDuty
            ? `في الخدمة • ${profile?.organizationNameAr || 'وزارة الصحة الأردنية'}`
            : 'خارج الخدمة الإسعافية'
        }
        subtitleEn={
          isOnDuty ? `On Duty • ${profile?.organizationNameEn || 'Ministry of Health'}` : 'Off Duty'
        }
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />

      {/* 2. Network Sync Indicator */}
      <NetworkStatusIndicator isOffline={false} />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { direction: isRTL ? 'rtl' : 'ltr' }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Incoming on-demand transport offer (30s countdown) */}
        <IncomingRideOffer isOnDuty={isOnDuty} />

        {/* 3. Controlled Simulation Warning Barrier */}
        <View style={styles.simulatedBanner}>
          <Text style={styles.simulatedText}>
            {t(
              '⚠️ بيئة تدريب ومحاكاة عملياتية معتمدة: لن يتم إرسال سيارات إسعاف حقيقية خارج نطاق التمرين المصرح به.',
              '⚠️ Authorized Controlled Simulation Mode: Live dispatch requires verified operational authorization.',
            )}
          </Text>
        </View>

        {/* 4. Readiness & Duty Banner */}
        <View style={styles.dutyCard}>
          <View style={styles.dutyHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dutyTitle}>
                {t('جاهزية الاستجابة الإسعافية', 'Emergency Duty Readiness')}
              </Text>
              <Text style={styles.dutySubtitle}>
                {isOnDuty
                  ? t(
                      'أنت متصل لاستقبال بلاغات الإنعاش والحالات الطارئة في نطاقك',
                      'Online to receive nearest critical emergency dispatches',
                    )
                  : t(
                      'تم إيقاف التتبع واستقبال البلاغات - أنت حالياً خارج الخدمة',
                      'Off duty - telemetry paused and dispatches disabled',
                    )}
              </Text>
            </View>
            <StatusBadge
              value={isOnDuty ? 'ON_DUTY' : 'OFF_DUTY'}
              labelAr={isOnDuty ? 'متاح للنداء' : 'خارج الخدمة'}
              labelEn={isOnDuty ? 'Available' : 'Off Duty'}
              type="custom"
              customColor={isOnDuty ? '#0F766E' : '#64748B'}
            />
          </View>

          {/* Privacy & GPS Tracking Status Indicator */}
          <View style={styles.telemetryStatusRow}>
            <Text style={styles.telemetryLabel}>
              {t('حالة تتبع الموقع (GPS):', 'Location Telemetry Status:')}
            </Text>
            <Text
              style={[
                styles.telemetryValue,
                { color: trackingState.isTrackingActive ? '#10B981' : '#94A3B8' },
              ]}
            >
              {trackingState.isTrackingActive
                ? t('نشط أثناء أداء المهمة الإسعافية فقط', 'Active (During active run only)')
                : t('متوقف تماماً (حفاظاً على الخصوصية)', 'Terminated (Privacy Compliant)')}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.dutyToggleButton,
                { backgroundColor: isOnDuty ? '#EF4444' : '#10B981' },
              ]}
              onPress={() => toggleDuty()}
            >
              <Text style={styles.dutyButtonText}>
                {isOnDuty
                  ? t('إنهاء المناوبة والتحويل لخارج الخدمة', 'Go Off Duty')
                  : t('تفعيل الجاهزية والبدء بالمناوبة', 'Go On Duty')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => router.push('/availability')}
            >
              <Text style={styles.settingsButtonText}>
                {t('إعدادات النطاق الجغرافي', 'Radius Settings')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5. Active Emergency Run Alert (If currently responding) */}
        {activeRun ? (
          <View style={styles.activeRunBox}>
            <View style={styles.runHeader}>
              <Text style={styles.runAlertTitle}>
                {t('🚨 مهمة إسعافية نشطة جارية الآن', '🚨 Ongoing Active Mission')}
              </Text>
              <StatusBadge
                value={activeRun.status}
                labelAr={activeRun.status}
                labelEn={activeRun.status}
                type="custom"
                customColor="#B71C1C"
              />
            </View>
            <Text style={styles.runDesc}>{activeRun.description}</Text>
            <View style={{ marginTop: 14, gap: 8 }}>
              <PrimaryButton
                titleAr="فتح مسار الملاحة وحالة البلاغ"
                titleEn="Open Navigation & Update Status"
                onPress={() => router.push(`/incident/${activeRun.id}`)}
              />
            </View>
          </View>
        ) : null}

        {/* 6. Dispatched Incident Callout Banner (Pending acceptance) */}
        {urgentDispatch && !activeRun ? (
          <View style={styles.urgentDispatchBox}>
            <View style={styles.runHeader}>
              <Text style={styles.urgentAlertTitle}>
                {t('⚡ بلاغ إسعافي جديد مسند إليك', '⚡ New Dispatched Call Assigned')}
              </Text>
              <StatusBadge value="ESI_1" labelAr="حالة حرجة" labelEn="Critical" type="esi" />
            </View>
            <Text style={styles.urgentDesc}>{urgentDispatch.description}</Text>
            <Text style={styles.urgentLoc}>
              {t(
                `الموقع: عمان - ${urgentDispatch.governorate} • على بعد 1.2 كم`,
                `Location: Amman • 1.2 km away`,
              )}
            </Text>
            <View style={{ marginTop: 12 }}>
              <PrimaryButton
                titleAr="معاينة البلاغ وقبول المهمة فوراً"
                titleEn="Review & Accept Mission"
                onPress={() => router.push(`/incident/${urgentDispatch.id}`)}
              />
            </View>
          </View>
        ) : null}

        {/* 7. Quick Operational Stats */}
        <Text style={styles.sectionTitle}>
          {t('مؤشرات الأداء الميداني', 'Operational Field Metrics')}
        </Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{activeIncidents.length}</Text>
            <Text style={styles.statLabel}>{t('البلاغات النشطة', 'Active Incidents')}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>5.0 كم</Text>
            <Text style={styles.statLabel}>{t('نطاق التغطية', 'Operating Radius')}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>100%</Text>
            <Text style={styles.statLabel}>{t('سجل الامتثال الطبي', 'Clinical Compliance')}</Text>
          </View>
        </View>

        {/* 8. Recent Assigned Dispatches List */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            {t('قائمة البلاغات المسندة', 'Assigned Incidents Queue')}
          </Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/incidents')}>
            <Text style={styles.seeAllText}>{t('عرض الكل', 'View All')}</Text>
          </TouchableOpacity>
        </View>

        {activeIncidents.map((incident) => (
          <TouchableOpacity
            key={incident.id}
            onPress={() => router.push(`/incident/${incident.id}`)}
            style={{ marginBottom: 12 }}
          >
            <IncidentCard
              incidentId={incident.incidentNumber}
              categoryAr={incident.category}
              categoryEn={incident.category}
              severityLevel={incident.severityLevel}
              governorate={incident.governorate}
            />
          </TouchableOpacity>
        ))}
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
  simulatedBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
  },
  simulatedText: {
    color: '#FCD34D',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  dutyCard: {
    backgroundColor: '#132238',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 18,
  },
  dutyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  dutyTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  dutySubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  telemetryStatusRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  telemetryLabel: {
    color: '#64748B',
    fontSize: 12,
  },
  telemetryValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionRow: {
    marginTop: 14,
    gap: 8,
  },
  dutyToggleButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  dutyButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  settingsButton: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#1E293B',
  },
  settingsButtonText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  activeRunBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: '#EF4444',
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 16,
    marginBottom: 18,
  },
  urgentDispatchBox: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderColor: '#38BDF8',
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 16,
    marginBottom: 18,
  },
  runHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  runAlertTitle: {
    color: '#FCA5A5',
    fontSize: 15,
    fontWeight: '700',
  },
  urgentAlertTitle: {
    color: '#38BDF8',
    fontSize: 15,
    fontWeight: '700',
  },
  runDesc: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 18,
  },
  urgentDesc: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 18,
  },
  urgentLoc: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 6,
  },
  sectionTitle: {
    color: '#F1F5F9',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  seeAllText: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#132238',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  statNumber: {
    color: '#38BDF8',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
  },
});
