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
  SearchInput,
  NetworkStatusIndicator,
  EmptyState,
} from '@med-rescue/ui-components';
import { SAMPLE_ASSIGNED_INCIDENTS } from '../../src/data/responderDispatches';

type FilterTab = 'ALL' | 'ASSIGNED' | 'ACTIVE' | 'COMPLETED';

export default function AssignedIncidentsScreen() {
  const router = useRouter();
  const { tokens, t, isRTL, toggleLocale } = useTheme();

  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredIncidents = SAMPLE_ASSIGNED_INCIDENTS.filter((inc) => {
    // Tab filter
    if (activeTab === 'ASSIGNED' && inc.status !== 'ASSIGNED') return false;
    if (
      activeTab === 'ACTIVE' &&
      !['ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'].includes(inc.status)
    )
      return false;
    if (activeTab === 'COMPLETED' && inc.status !== 'COMPLETED') return false;

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = inc.incidentNumber.toLowerCase().includes(q);
      const matchCat = inc.category.toLowerCase().includes(q);
      const matchGov = inc.governorate.toLowerCase().includes(q);
      const matchDesc = inc.description?.toLowerCase().includes(q);
      if (!matchNum && !matchCat && !matchGov && !matchDesc) return false;
    }

    return true;
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="سجل البلاغات المسندة"
        titleEn="Assigned Incidents"
        subtitleAr="الحالات الإسعافية الطارئة المسندة إلى وحدتك"
        subtitleEn="Emergency incidents assigned to your unit"
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />
      <NetworkStatusIndicator isConnected={true} />

      {/* Filter Tabs */}
      <View style={styles.tabBar}>
        {(['ALL', 'ASSIGNED', 'ACTIVE', 'COMPLETED'] as FilterTab[]).map((tab) => {
          const isSelected = activeTab === tab;
          let labelAr = 'الكل';
          let labelEn = 'All';
          if (tab === 'ASSIGNED') {
            labelAr = 'قيد الانتظار';
            labelEn = 'Assigned';
          } else if (tab === 'ACTIVE') {
            labelAr = 'جارية الآن';
            labelEn = 'Active';
          } else if (tab === 'COMPLETED') {
            labelAr = 'مكتملة';
            labelEn = 'Completed';
          }

          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabItem, isSelected && styles.tabItemSelected]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, isSelected && styles.tabTextSelected]}>
                {t(labelAr, labelEn)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Search Bar */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <SearchInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('البحث برقم البلاغ أو التصنيف...', 'Search by ID or category...')}
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { direction: isRTL ? 'rtl' : 'ltr' },
        ]}
      >
        {filteredIncidents.length === 0 ? (
          <EmptyState
            titleAr="لا توجد بلاغات مسندة تطابق البحث"
            titleEn="No matching incidents found"
            descriptionAr="لم يتم العثور على بلاغات إسعافية مطابقة لمعايير التصفية الحالية."
            descriptionEn="No emergency dispatches match your selected filter criteria."
          />
        ) : (
          filteredIncidents.map((incident) => (
            <TouchableOpacity
              key={incident.id}
              onPress={() => router.push(`/incident/${incident.id}`)}
              style={{ marginBottom: 12 }}
            >
              <IncidentCard
                incidentNumber={incident.incidentNumber}
                category={incident.category}
                severityLevel={incident.severityLevel}
                status={incident.status}
                timeAgo="قبل دقائق"
                distance="1.2 كم"
                governorate={incident.governorate}
                description={incident.description || undefined}
              />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A192F',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#132238',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    gap: 8,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  tabItemSelected: {
    backgroundColor: '#1E293B',
  },
  tabText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextSelected: {
    color: '#38BDF8',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
});
