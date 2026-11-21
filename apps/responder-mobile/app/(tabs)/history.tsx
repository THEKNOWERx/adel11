import React from 'react';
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
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import { SAMPLE_ASSIGNED_INCIDENTS } from '../../src/data/responderDispatches';

export default function ActivityHistoryScreen() {
  const router = useRouter();
  const { tokens, t, isRTL, toggleLocale } = useTheme();

  const completedIncidents = SAMPLE_ASSIGNED_INCIDENTS.filter((i) => i.status === 'COMPLETED');

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="سجل المهام والتدخلات الإسعافية"
        titleEn="Mission Activity History"
        subtitleAr="سجل البلاغات المكتملة وإحصائيات الاستجابة"
        subtitleEn="Completed dispatches & field statistics"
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
        {/* Performance Summary Banner */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>18</Text>
            <Text style={styles.metricLabel}>{t('مهام هذا الشهر', 'Missions this Month')}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>4.2 د</Text>
            <Text style={styles.metricLabel}>{t('متوسط زمن الوصول', 'Avg Arrival Time')}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>100%</Text>
            <Text style={styles.metricLabel}>{t('نسبة التسليم السليم', 'Handover Success')}</Text>
          </View>
        </View>

        {/* List of Historical Runs */}
        <Text style={styles.sectionTitle}>{t('البلاغات الإسعافية المكتملة', 'Completed Dispatches')}</Text>

        {completedIncidents.map((incident) => (
          <TouchableOpacity
            key={incident.id}
            onPress={() => router.push(`/incident/${incident.id}`)}
            style={{ marginBottom: 12 }}
          >
            <IncidentCard
              incidentNumber={incident.incidentNumber}
              category={incident.category}
              severityLevel={incident.severityLevel}
              status="COMPLETED"
              timeAgo="اليوم • 14:20"
              distance="1.2 كم"
              governorate={incident.governorate}
              description={incident.description || undefined}
            />
          </TouchableOpacity>
        ))}

        {/* Audit Compliance Footer */}
        <View style={styles.auditBox}>
          <Text style={styles.auditText}>
            {t(
              '⚖️ تخضع جميع سجلات التدخل الميداني للأرشفة الرسمية لدى وزارة الصحة الأردنية لأغراض ضبط الجودة السريرية والسلامة العامة.',
              '⚖️ All field intervention records are archived in compliance with Ministry of Health clinical quality regulations.'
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
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#132238',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  metricValue: {
    color: '#38BDF8',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  metricLabel: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  auditBox: {
    marginTop: 20,
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
  },
  auditText: {
    color: '#64748B',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
