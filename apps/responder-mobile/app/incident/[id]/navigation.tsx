import React, { useState } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import { SAMPLE_ASSIGNED_INCIDENTS } from '../../../src/data/responderDispatches';
import { DutyLocationService } from '../../../src/services/dutyLocationService';
import { ResponderIncidentService } from '../../../src/services/responderIncidentService';

export default function IncidentNavigationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tokens, t, isRTL, toggleLocale } = useTheme();

  const foundIncident = SAMPLE_ASSIGNED_INCIDENTS.find((i) => i.id === id) || SAMPLE_ASSIGNED_INCIDENTS[0];
  const [incident, setIncident] = useState(foundIncident);

  const [simulatedEtaMinutes, setSimulatedEtaMinutes] = useState(3);
  const [distanceMeters, setDistanceMeters] = useState(1200);

  const handleMarkArrived = async () => {
    const res = await ResponderIncidentService.transitionIncidentStatus(incident, 'ARRIVED');
    if (res.success && res.incident) {
      setIncident(res.incident);
      Alert.alert(
        t('تم تأكيد الوصول إلى موقع الحادث', 'Arrived at Scene'),
        t('تم تحديث الحالة إلى (ARRIVED). يرجى البدء بإجراءات التقييم والإنعاش الفوري.', 'Status set to ARRIVED. Begin triage and first-aid.')
      );
      router.back();
    } else {
      Alert.alert(t('خطأ', 'Error'), res.error || 'تعذر تحديث الحالة');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="ملاحة المسار الميداني"
        titleEn="Field Navigation Route"
        subtitleAr={`المسار إلى موقع بلاغ ${incident.incidentNumber}`}
        subtitleEn={`Route to incident ${incident.incidentNumber}`}
        showBack
        onBackPress={() => router.back()}
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />
      <NetworkStatusIndicator isConnected={true} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { direction: isRTL ? 'rtl' : 'ltr' },
        ]}
      >
        {/* Navigation HUD Banner */}
        <View style={styles.hudCard}>
          <View style={styles.hudHeader}>
            <View>
              <Text style={styles.hudDistance}>1.2 كم</Text>
              <Text style={styles.hudEta}>{t('الوقت التقديري للوصول: 3 دقائق', 'ETA: 3 minutes')}</Text>
            </View>
            <View style={styles.hudManeuverIcon}>
              <Text style={{ fontSize: 28, color: '#38BDF8' }}>⬆️ ➡️</Text>
            </View>
          </View>
          <View style={styles.maneuverTextBox}>
            <Text style={styles.maneuverInstruction}>
              {t(
                'بعد 350 متراً: انعطف يميناً عند إشارة الدوار الثالث باتجاه شارع زهران',
                'In 350m: Turn right at 3rd Circle towards Zahran Street'
              )}
            </Text>
          </View>
        </View>

        {/* Scene Coordinates & Map Placeholder Card */}
        <View style={styles.mapCard}>
          <View style={styles.mapMock}>
            <Text style={styles.mapMockText}>🗺️ خريطة ملاحة مسار الطوارئ الميداني</Text>
            <Text style={styles.mapCoords}>
              {incident.latitude.toFixed(5)}° N, {incident.longitude.toFixed(5)}° E
            </Text>
            <View style={styles.sceneMarker}>
              <Text style={styles.markerText}>📍 موقع المصاب (الدوار الثالث - مبنى تجاري)</Text>
            </View>
          </View>
        </View>

        {/* Emergency Corridor Vehicle Safety Notice */}
        <View style={styles.safetyCard}>
          <Text style={styles.safetyTitle}>
            {t('🚨 تعليمات أمان مسار الطوارئ', '🚨 Emergency Corridor Safety')}
          </Text>
          <Text style={styles.safetyBody}>
            {t(
              '1. شغل إشارات التنبيه الضوئية والصوتية المعتمدة لمركبة الإسعاف / الدراجة النارية.\n' +
                '2. توخ الحذر الشديد عند عبور التقاطعات والإشارات الضوئية الحمراء.\n' +
                '3. تجنب المناورات العكسية المفاجئة في الأنفاق والجسور المزدحمة.',
              '1. Operate sirens and beacons responsibly.\n' +
                '2. Exercise extreme caution at intersections.\n' +
                '3. Avoid hazardous reverse moves in crowded corridors.'
            )}
          </Text>
        </View>

        {/* Action Controls */}
        <View style={{ marginTop: 16, gap: 10 }}>
          <PrimaryButton
            labelAr="تأكيد الوصول إلى موقع الحادث (ARRIVED)"
            labelEn="Confirm Arrival at Scene (ARRIVED)"
            onPress={handleMarkArrived}
          />

          <SecondaryButton
            labelAr="تحديد أقرب مستشفى طوارئ للتحويل (Handoff)"
            labelEn="Select Nearest Emergency Hospital"
            onPress={() =>
              Alert.alert(
                t('المستشفيات الأقرب للاستقبال', 'Nearest Receiving Hospitals'),
                t(
                  '1. مستشفى الأردن (0.8 كم) - قسم طوارئ جاهز\n2. مستشفى الخالدي (1.1 كم) - مركز قسطرة وإنعاش\n3. مجمع فلسطين الطبي (2.5 كم)',
                  '1. Jordan Hospital (0.8 km) - ER Ready\n2. Al Khalidi Hospital (1.1 km) - Cath Lab Ready'
                )
              )
            }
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
  hudCard: {
    backgroundColor: '#0F2744',
    borderColor: '#38BDF8',
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  hudHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hudDistance: {
    color: '#F8FAFC',
    fontSize: 28,
    fontWeight: '800',
  },
  hudEta: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  hudManeuverIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  maneuverTextBox: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 189, 248, 0.2)',
  },
  maneuverInstruction: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  mapCard: {
    backgroundColor: '#132238',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  mapMock: {
    height: 180,
    backgroundColor: '#0B1524',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  mapMockText: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  mapCoords: {
    color: '#38BDF8',
    fontSize: 13,
    marginBottom: 10,
  },
  sceneMarker: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  markerText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '600',
  },
  safetyCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  safetyTitle: {
    color: '#FCD34D',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  safetyBody: {
    color: '#CBD5E1',
    fontSize: 12,
    lineHeight: 18,
  },
});
