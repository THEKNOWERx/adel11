import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, StatusBar, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import { SAMPLE_ASSIGNED_INCIDENTS } from '../../src/data/responderDispatches';
import { ResponderIncidentService } from '../../src/services/responderIncidentService';
import { DutyLocationService } from '../../src/services/dutyLocationService';
import { useResponderAuth } from '../../src/auth/ResponderAuthContext';

export default function IncidentDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, isRTL, toggleLocale } = useTheme();
  const { isOnDuty, toggleDuty } = useResponderAuth();

  const foundIncident =
    SAMPLE_ASSIGNED_INCIDENTS.find((i) => i.id === id) || SAMPLE_ASSIGNED_INCIDENTS[0]!;
  const [incident, setIncident] = useState(foundIncident);
  const [isUpdating, setIsUpdating] = useState(false);

  const esiInfo = ResponderIncidentService.formatEsiSeverity(
    incident.severityLevel,
    isRTL ? 'ar' : 'en',
  );

  const handleAcceptMission = async () => {
    setIsUpdating(true);
    try {
      if (!isOnDuty) {
        await toggleDuty(true);
      }
      DutyLocationService.setActiveIncident(incident.id);

      const res = await ResponderIncidentService.transitionIncidentStatus(incident, 'ACCEPTED');
      if (res.success && res.incident) {
        setIncident(res.incident);
        Alert.alert(
          t('تم قبول المهمة الإسعافية', 'Mission Accepted'),
          t(
            'تم تفعيل التتبع الميداني للمهمة. يرجى التوجه إلى الموقع فوراً.',
            'Duty tracking active. Please proceed to the scene.',
          ),
        );
      } else {
        Alert.alert(t('خطأ', 'Error'), res.error || 'تعذر قبول البلاغ');
      }
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr={`بلاغ: ${incident.incidentNumber}`}
        titleEn={`Incident: ${incident.incidentNumber}`}
        subtitleAr={`${incident.category} • ${incident.governorate}`}
        subtitleEn={`${incident.category} • ${incident.governorate}`}
        showBack
        onBackPress={() => router.back()}
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />
      <NetworkStatusIndicator isOffline={false} />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { direction: isRTL ? 'rtl' : 'ltr' }]}
      >
        {/* Status & Urgency Header Card */}
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.incidentNumText}>{incident.incidentNumber}</Text>
              <Text style={styles.timeText}>
                {t('ورد البلاغ قبل 4 دقائق', 'Reported 4 minutes ago')}
              </Text>
            </View>
            <StatusBadge
              value={incident.status}
              labelAr={incident.status}
              labelEn={incident.status}
              type="custom"
              customColor={incident.status === 'COMPLETED' ? '#0F766E' : '#B71C1C'}
            />
          </View>

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.urgencyBadge,
                { borderColor: esiInfo.variant === 'danger' ? '#EF4444' : '#F59E0B' },
              ]}
            >
              <Text
                style={[
                  styles.urgencyText,
                  { color: esiInfo.variant === 'danger' ? '#FCA5A5' : '#FCD34D' },
                ]}
              >
                {esiInfo.label}
              </Text>
            </View>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{incident.category}</Text>
            </View>
          </View>

          {/* Description */}
          <Text style={styles.sectionHeader}>
            {t('وصف الحالة الإسعافية الواردة', 'Incident Description')}
          </Text>
          <Text style={styles.descriptionText}>{incident.description}</Text>
        </View>

        {/* Location & Navigation Card */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('الموقع الجغرافي ونقطة الدلالة', 'Geographic Location')}
          </Text>
          <View style={styles.locRow}>
            <Text style={styles.locLabel}>{t('المحافظة / المنطقة:', 'Governorate / Area:')}</Text>
            <Text style={styles.locValue}>{incident.governorate} - الدوار الثالث، جبل عمان</Text>
          </View>
          <View style={styles.locRow}>
            <Text style={styles.locLabel}>{t('الإحداثيات الجغرافية:', 'GPS Coordinates:')}</Text>
            <Text style={styles.locValue}>
              {incident.latitude.toFixed(4)}° N, {incident.longitude.toFixed(4)}° E
            </Text>
          </View>
          <View style={styles.locRow}>
            <Text style={styles.locLabel}>{t('المسافة التقديرية:', 'Estimated Distance:')}</Text>
            <Text style={[styles.locValue, { color: '#38BDF8', fontWeight: '700' }]}>
              1.2 كم (حوالي 3 دقائق)
            </Text>
          </View>

          <View style={{ marginTop: 14 }}>
            <PrimaryButton
              titleAr="فتح مسار الملاحة المباشر للحادث"
              titleEn="Open Turn-by-Turn Navigation"
              onPress={() => router.push(`/incident/${incident.id}/navigation`)}
            />
          </View>
        </View>

        {/* Action Controls Depending on State */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('إجراءات الاستجابة والتحكم الميداني', 'Operational Action Controls')}
          </Text>

          <View style={{ gap: 10, marginTop: 10 }}>
            {incident.status === 'ASSIGNED' ? (
              <PrimaryButton
                titleAr="قبول المهمة الإسعافية والانطلاق (Accept)"
                titleEn="Accept Mission & Deploy"
                onPress={handleAcceptMission}
                isLoading={isUpdating}
                disabled={isUpdating}
              />
            ) : (
              <PrimaryButton
                titleAr="تحديث الحالة التشغيلية (EN ROUTE / ARRIVED...)"
                titleEn="Update Operational Status"
                onPress={() => router.push(`/incident/${incident.id}/status-update`)}
              />
            )}

            <SecondaryButton
              titleAr="سجل التواصل والملاحظات الميدانية (0 تسريب للبيانات)"
              titleEn="Field Notes & Dispatch Log"
              onPress={() => router.push(`/incident/${incident.id}/communication`)}
            />
          </View>
        </View>

        {/* Safety & Protocol Banner */}
        <View style={styles.safetyBox}>
          <Text style={styles.safetyText}>
            {t(
              '⚠️ تنبيه سريري: التطبيق أداة دعم لوجستي وميداني ولا يقدم تشخيصاً طبياً مستقلاً. التزم ببروتوكولات الإنعاش المعتمدة من وزارة الصحة الأردنية.',
              '⚠️ Clinical Note: Logistic tool only. Does not replace professional clinical protocols.',
            )}
          </Text>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  incidentNumText: {
    color: '#38BDF8',
    fontSize: 16,
    fontWeight: '700',
  },
  timeText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  urgencyBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  urgencyText: {
    fontSize: 12,
    fontWeight: '700',
  },
  categoryBadge: {
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#1E293B',
  },
  categoryText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  descriptionText: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 20,
  },
  locRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  locLabel: {
    color: '#94A3B8',
    fontSize: 13,
  },
  locValue: {
    color: '#F1F5F9',
    fontSize: 13,
  },
  safetyBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  safetyText: {
    color: '#FCA5A5',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
