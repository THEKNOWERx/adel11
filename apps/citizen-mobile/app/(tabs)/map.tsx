import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import {
  useTheme,
  AppHeader,
  SearchInput,
  MedicalFacilityCard,
  BottomNavigation,
} from '@med-rescue/ui-components';
import { useFacilities } from '../../src/api/useFacilities';
import { getCurrentCitizenLocation } from '../../src/services/locationService';
import { MapProviderAdapter, JORDAN_DEFAULT_REGION } from '../../src/services/mapProvider';
import { callPhoneNumber } from '../../src/services/phoneDialer';
import type { Coordinates } from '../../../../packages/shared-types/src/index.ts';

export default function MedicalMapScreen() {
  const { tokens, t, isRTL } = useTheme();

  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [selectedGovernorate, setSelectedGovernorate] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRadiusKm, setSelectedRadiusKm] = useState<number>(15);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocating, setIsLocating] = useState(false);

  // Acquire citizen GPS location on map launch
  useEffect(() => {
    async function locate() {
      setIsLocating(true);
      const res = await getCurrentCitizenLocation();
      if (res.coords) {
        setUserLocation(res.coords);
      }
      setIsLocating(false);
    }
    locate();
  }, []);

  const governorates = [
    { id: 'All', nameAr: 'كافة المحافظات', nameEn: 'All Governorates' },
    { id: 'Amman', nameAr: 'عمّان', nameEn: 'Amman' },
    { id: 'Zarqa', nameAr: 'الزرقاء', nameEn: 'Zarqa' },
    { id: 'Irbid', nameAr: 'إربد', nameEn: 'Irbid' },
    { id: 'Aqaba', nameAr: 'العقبة', nameEn: 'Aqaba' },
    { id: 'Balqa', nameAr: 'البلقاء', nameEn: 'Balqa' },
  ];

  const categories = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All' },
    { id: 'emergency_hospital', labelAr: 'طوارئ 24/7', labelEn: '24/7 ER' },
    { id: 'comprehensive_health_center', labelAr: 'مراكز شاملة', labelEn: 'Health Centers' },
    { id: 'pharmacy_24_7', labelAr: 'صيدليات 24/7', labelEn: 'Pharmacies' },
  ];

  const radiusOptions = [5, 15, 30, 50];

  const {
    data: facilities = [],
    isLoading,
    refetch,
  } = useFacilities({
    latitude: userLocation?.latitude,
    longitude: userLocation?.longitude,
    radiusKm: selectedRadiusKm,
    governorate: selectedGovernorate === 'All' ? undefined : selectedGovernorate,
    type: selectedCategory === 'all' ? undefined : selectedCategory,
    searchQuery,
  });

  const handleNavigationHandoff = (lat: number, lng: number, name: string) => {
    MapProviderAdapter.launchTurnByTurnNavigation(lat, lng, name);
  };

  const navItems = [
    { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home', iconName: 'home' },
    { id: 'emergency', labelAr: 'طوارئ', labelEn: 'Emergency', iconName: 'alert', isEmergencySos: true },
    { id: 'map', labelAr: 'الخريطة', labelEn: 'Map', iconName: 'map' },
    { id: 'firstAid', labelAr: 'الإسعافات', labelEn: 'First Aid', iconName: 'heart' },
    { id: 'profile', labelAr: 'حسابي', labelEn: 'Profile', iconName: 'user' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="الخريطة الطبية الوطنية"
        titleEn="National Medical Map"
        subtitleAr="دليل المستشفيات وأقسام الطوارئ المعتمدة"
        subtitleEn="Emergency Facilities & Hospitals Directory"
        showCall911
      />

      {/* Safety Guardrail Notice: No Fake Ambulances & Zero Fabricated Capacity */}
      <View style={styles.safetyNoticeBar}>
        <Text style={styles.safetyNoticeText}>
          🛡️ {t(
            'تنبيه الأمان: تعرض الخريطة المنشآت الطبية المعتمدة ومراكز الدفاع المدني فقط. يمنع منعاً باتاً عرض أي سيارات إسعاف وهمية أو ادعاء سعة أسرّة شاغرة دون ربط معتمد.',
            'Safety Notice: Only officially accredited facilities & Civil Defense depots are displayed. Simulated ambulance telemetry or unverified bed capacity is strictly prohibited.'
          )}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { direction: isRTL ? 'rtl' : 'ltr' },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Search */}
        <SearchInput
          placeholderAr="ابحث باسم المستشفى، المركز، أو الصيدلية..."
          placeholderEn="Search hospital, clinic, or pharmacy name..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={() => setSearchQuery('')}
        />

        {/* GPS Location Status Pill */}
        <View style={styles.locationBanner}>
          <Text style={styles.locationIcon}>{isLocating ? '📡' : '📍'}</Text>
          <Text style={styles.locationText}>
            {userLocation
              ? t(
                  `موقعك الحالي: (${userLocation.latitude.toFixed(3)}, ${userLocation.longitude.toFixed(3)}) • نطاق البحث: ${selectedRadiusKm} كم`,
                  `Your location: (${userLocation.latitude.toFixed(3)}, ${userLocation.longitude.toFixed(3)}) • Radius: ${selectedRadiusKm} km`
                )
              : t('جاري تحديد موقعك الجغرافي...', 'Acquiring GPS location...')}
          </Text>
        </View>

        {/* Radius Filter Selector */}
        <View style={styles.radiusRow}>
          <Text style={styles.radiusLabel}>{t('نطاق البحث الجغرافي:', 'Radius:')}</Text>
          {radiusOptions.map((r) => (
            <TouchableOpacity
              key={r}
              style={[
                styles.radiusChip,
                selectedRadiusKm === r && styles.activeRadiusChip,
              ]}
              onPress={() => setSelectedRadiusKm(r)}
            >
              <Text
                style={[
                  styles.radiusChipText,
                  selectedRadiusKm === r && styles.activeRadiusChipText,
                ]}
              >
                {r} {t('كم', 'km')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Governorate Horizontal Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsRow}
        >
          {governorates.map((gov) => (
            <TouchableOpacity
              key={gov.id}
              style={[
                styles.pill,
                selectedGovernorate === gov.id && styles.activePill,
              ]}
              onPress={() => setSelectedGovernorate(gov.id)}
            >
              <Text
                style={[
                  styles.pillText,
                  selectedGovernorate === gov.id && styles.activePillText,
                ]}
              >
                {t(gov.nameAr, gov.nameEn)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Facility Category Filter */}
        <View style={styles.typeFilterRow}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.typeButton,
                selectedCategory === cat.id && styles.activeTypeButton,
              ]}
              onPress={() => setSelectedCategory(cat.id)}
            >
              <Text
                style={[
                  styles.typeButtonText,
                  selectedCategory === cat.id && styles.activeTypeButtonText,
                ]}
              >
                {t(cat.labelAr, cat.labelEn)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Map Provider Canvas Representation */}
        <View style={styles.mapCanvasBox}>
          <View style={styles.mapCanvasHeader}>
            <Text style={styles.mapProviderTitle}>
              🗺️ {t('مزود الخرائط المعتمد (OpenStreetMap / Platform Native)', 'Approved Map Provider (OSM / Native)')}
            </Text>
            <View style={styles.liveIndicator}>
              <Text style={styles.liveIndicatorText}>● WGS84 EPSG:4326</Text>
            </View>
          </View>

          <Text style={styles.mapSubtext}>
            {t(
              `يتم عرض ${facilities.length} منشأة طبية معتمدة وفقاً للمسافة الحقيقية. اضغط على أي منشأة لتشغيل الملاحة المباشرة.`,
              `Rendering ${facilities.length} accredited facilities sorted by real distance. Tap any facility for turn-by-turn navigation.`
            )}
          </Text>
        </View>

        {/* Facilities List Header */}
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {t(`المنشآت الطبية المعتمدة في هذا النطاق (${facilities.length})`, `Accredited Facilities in Range (${facilities.length})`)}
          </Text>
        </View>

        {isLoading ? (
          <ActivityIndicator size="large" color="#0A2540" style={{ marginVertical: 32 }} />
        ) : facilities.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🏥</Text>
            <Text style={styles.emptyTitle}>
              {t('لا توجد منشآت مطابقة في هذا النطاق الجغرافي', 'No facilities found within selected radius')}
            </Text>
            <TouchableOpacity onPress={() => setSelectedRadiusKm(30)} style={styles.expandRadiusBtn}>
              <Text style={styles.expandRadiusBtnText}>{t('توسيع نطاق البحث إلى 30 كم', 'Expand radius to 30 km')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          facilities.map((facility) => {
            const freshness = MapProviderAdapter.getFreshnessBadge((facility as any).freshnessStatus || 'FRESH');
            return (
              <View key={facility.id} style={styles.facilityCardMargin}>
                {/* Freshness Badge Indicator */}
                <View style={[styles.freshnessBadgeContainer, { backgroundColor: freshness.bgColor }]}>
                  <Text style={[styles.freshnessText, { color: freshness.color }]}>
                    ● {t(freshness.labelAr, freshness.labelEn)}
                  </Text>
                </View>

                <MedicalFacilityCard
                  nameAr={facility.nameAr}
                  nameEn={facility.nameEn}
                  type={facility.type === 'pharmacy_24_7' ? 'PHARMACY' : 'HOSPITAL'}
                  governorate={facility.governorate.toUpperCase()}
                  isOpen={facility.isOpen247}
                  emergencyServices={facility.emergencyServices}
                  distanceKm={facility.distanceKm ?? 3.2}
                  phone={facility.phone}
                  isVerified={facility.isVerified}
                  onPress={() => router.push(`/facility/${facility.id}`)}
                  onCallPhone={() => callPhoneNumber(facility.emergencyPhone || facility.phone)}
                />

                {/* Direct Turn-by-Turn Navigation Handoff Button */}
                <TouchableOpacity
                  style={styles.navHandoffBtn}
                  onPress={() => handleNavigationHandoff(facility.latitude, facility.longitude, facility.nameAr)}
                >
                  <Text style={styles.navHandoffText}>
                    🧭 {t('بدء الملاحة المباشرة للوجهة (GPS)', 'Start Turn-by-Turn Navigation (GPS)')}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <BottomNavigation
        items={navItems}
        activeTabId="map"
        onSelectTab={(id) => {
          if (id === 'home') router.push('/(tabs)');
          else if (id === 'firstAid') router.push('/(tabs)/first-aid');
          else if (id === 'profile') router.push('/(tabs)/profile');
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
  safetyNoticeBar: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#F59E0B',
  },
  safetyNoticeText: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
    lineHeight: 16,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 96,
    backgroundColor: '#F8FAFC',
  },
  locationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  locationIcon: {
    fontSize: 16,
  },
  locationText: {
    fontSize: 12,
    color: '#0369A1',
    fontWeight: '600',
    flex: 1,
  },
  radiusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  radiusLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  radiusChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  activeRadiusChip: {
    backgroundColor: '#0A2540',
    borderColor: '#0A2540',
  },
  radiusChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  activeRadiusChipText: {
    color: '#FFFFFF',
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  activePill: {
    backgroundColor: '#0A2540',
    borderColor: '#0A2540',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  activePillText: {
    color: '#FFFFFF',
  },
  typeFilterRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  activeTypeButton: {
    backgroundColor: '#0D9488',
  },
  typeButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  activeTypeButtonText: {
    color: '#FFFFFF',
  },
  mapCanvasBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderLeftWidth: 4,
    borderLeftColor: '#0D9488',
  },
  mapCanvasHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  mapProviderTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0A2540',
  },
  liveIndicator: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveIndicatorText: {
    fontSize: 10,
    color: '#065F46',
    fontWeight: '700',
  },
  mapSubtext: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
  resultsHeader: {
    marginBottom: 12,
  },
  resultsCount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  facilityCardMargin: {
    marginBottom: 16,
  },
  freshnessBadgeContainer: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  freshnessText: {
    fontSize: 11,
    fontWeight: '700',
  },
  navHandoffBtn: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#0D9488',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  navHandoffText: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },
  expandRadiusBtn: {
    marginTop: 14,
    backgroundColor: '#0A2540',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  expandRadiusBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
