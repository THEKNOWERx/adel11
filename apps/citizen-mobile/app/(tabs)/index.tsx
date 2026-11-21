import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import {
  useTheme,
  AppHeader,
  EmergencyButton,
  SearchInput,
  MedicalFacilityCard,
  BottomNavigation,
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import { useFacilities } from '../../src/api/useFacilities';
import { useCreateEmergencyIncident } from '../../src/api/useIncidents';
import { getCurrentCitizenLocation } from '../../src/services/locationService';
import { callEmergencyCivilDefense, callPhoneNumber } from '../../src/services/phoneDialer';

export default function CitizenHomeScreen() {
  const { tokens, t, isRTL, toggleLocale } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeIncidentId, setActiveIncidentId] = useState<string | null>(null);

  // TanStack Query for facilities
  const {
    data: facilities = [],
    isLoading: isLoadingFacilities,
    isError: isFacilitiesError,
    refetch: refetchFacilities,
  } = useFacilities({ searchQuery });

  // TanStack Mutation for Emergency SOS Dispatch
  const createIncidentMutation = useCreateEmergencyIncident();

  const handleSosTrigger = async () => {
    try {
      // 1. Get current GPS coordinates
      const loc = await getCurrentCitizenLocation();

      // 2. Submit to backend API
      const result = await createIncidentMutation.mutateAsync({
        category: 'MEDICAL_EMERGENCY_SOS',
        severity_level: 'ESI_1',
        latitude: loc.coords?.latitude ?? 31.9539,
        longitude: loc.coords?.longitude ?? 35.9106,
        governorate: loc.governorate,
        description: 'Citizen triggered immediate emergency SOS via mobile app.',
      });

      // ONLY reached if backend confirms success!
      setActiveIncidentId(result.id);

      Alert.alert(
        t('تم تأكيد إرسال طلب النجدة بنجاح ✅', 'Emergency SOS Confirmed ✅'),
        t(
          `تم تسجيل البلاغ رقم: ${result.incidentNumber || result.id.slice(0, 8)} في محافظة ${loc.governorate}.\nتم إشعار غرف العمليات الطارئة وجاري التوجيه. يمكنك أيضاً الاتصال مباشرة بـ 911.`,
          `Incident #${result.incidentNumber || result.id.slice(0, 8)} confirmed in ${loc.governorate}.\nEmergency dispatch notified. You may also call 911 directly.`
        ),
        [
          {
            text: t('اتصال مباشر بـ 911', 'Call 911 Directly'),
            onPress: callEmergencyCivilDefense,
            style: 'destructive',
          },
          {
            text: t('عرض التفاصيل', 'View Details'),
            style: 'default',
          },
        ]
      );
    } catch (err: unknown) {
      // MANDATORY SAFETY GUARDRAIL:
      // If backend fails, NEVER claim request was delivered! Direct to 911.
      const msg = err instanceof Error ? err.message : 'تعذر الاتصال بالخادم';
      Alert.alert(
        t('تنبيه: تعذر إرسال البلاغ للخادم ⚠️', 'Warning: Request Not Confirmed ⚠️'),
        t(
          `${msg}\n\nيرجى الاتصال فوراً برقم طوارئ الدفاع المدني الأردني (911).`,
          `${msg}\n\nPlease dial Jordan Civil Defense (911) immediately for life-saving assistance.`
        ),
        [
          {
            text: t('اتصال فوري بـ 911', 'Dial 911 Now'),
            onPress: callEmergencyCivilDefense,
            style: 'destructive',
          },
          {
            text: t('إلغاء', 'Cancel'),
            style: 'cancel',
          },
        ]
      );
    }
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

      {/* 1. Header with Direct 911 Button & Language Toggle */}
      <AppHeader
        titleAr="ميد-ريسكيو الأردن"
        titleEn="MED-RESCUE Jordan"
        subtitleAr="المنصة الوطنية للإسعاف والطوارئ"
        subtitleEn="Emergency Medical Platform"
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
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Top Emergency Callout Bar */}
        <TouchableOpacity
          style={styles.civilDefenseTopBar}
          onPress={callEmergencyCivilDefense}
          accessibilityRole="button"
        >
          <Text style={styles.civilDefenseTopText}>
            🚨 {t('طوارئ الدفاع المدني الأردني: اتصل بـ 911', 'Jordan Civil Defense Emergency: Call 911')}
          </Text>
        </TouchableOpacity>

        {/* 3. Central SOS Emergency Trigger Card */}
        <View style={styles.sosCard}>
          <Text style={[styles.sosTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('طلب نجدة طبية عاجلة', 'Urgent Medical Emergency')}
          </Text>
          <Text style={[styles.sosSubtitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t(
              'اضغط واستمر لمدة 3 ثوانٍ لإرسال موقعك الفوري لغرفة العمليات',
              'Press and hold for 3 seconds to transmit your exact GPS location'
            )}
          </Text>

          <View style={styles.sosContainer}>
            {createIncidentMutation.isPending ? (
              <View style={styles.pendingSosBox}>
                <ActivityIndicator size="large" color="#D32F2F" />
                <Text style={styles.pendingSosText}>
                  {t('جاري التحقق وإرسال إحداثيات الموقع...', 'Confirming and transmitting GPS coordinates...')}
                </Text>
              </View>
            ) : (
              <EmergencyButton onTrigger={handleSosTrigger} holdDurationSeconds={3.0} />
            )}
          </View>

          {activeIncidentId && (
            <View style={styles.activeIncidentBanner}>
              <Text style={styles.activeIncidentText}>
                {t(`🟢 لديك بلاغ نجدة نشط (#${activeIncidentId.slice(0, 8)})`, `🟢 Active Incident (#${activeIncidentId.slice(0, 8)})`)}
              </Text>
            </View>
          )}
        </View>

        {/* 4. Quick Action Shortcuts (Map, First Aid, Contacts, Medical ID) */}
        <View style={styles.shortcutsRow}>
          <TouchableOpacity
            style={styles.shortcutItem}
            onPress={() => router.push('/(tabs)/map')}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: '#E0F2FE' }]}>
              <Text style={styles.shortcutIcon}>🗺️</Text>
            </View>
            <Text style={styles.shortcutLabel}>{t('خريطة المشافي', 'Medical Map')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shortcutItem}
            onPress={() => router.push('/(tabs)/first-aid')}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: '#DCFCE7' }]}>
              <Text style={styles.shortcutIcon}>🩺</Text>
            </View>
            <Text style={styles.shortcutLabel}>{t('دليل الإسعاف', 'First Aid')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shortcutItem}
            onPress={() => router.push('/emergency-contacts')}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: '#FEF3C7' }]}>
              <Text style={styles.shortcutIcon}>📞</Text>
            </View>
            <Text style={styles.shortcutLabel}>{t('أرقام الطوارئ', 'Contacts')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shortcutItem}
            onPress={() => router.push('/emergency-info')}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: '#FEE2E2' }]}>
              <Text style={styles.shortcutIcon}>🩸</Text>
            </View>
            <Text style={styles.shortcutLabel}>{t('هويتي الطبية', 'Medical ID')}</Text>
          </TouchableOpacity>
        </View>

        {/* 5. Search Bar */}
        <View style={styles.searchSection}>
          <SearchInput
            placeholderAr="ابحث عن مستشفى، قسم طوارئ، أو صيدلية 24/7..."
            placeholderEn="Search hospitals, emergency rooms, or pharmacies..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
          />
        </View>

        {/* 6. Nearest Verified Medical Facilities */}
        <View style={styles.facilitiesSection}>
          <View style={styles.facilitiesHeader}>
            <Text style={[styles.sectionTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
              {t('أقرب المستشفيات وأقسام الطوارئ المعتمدة', 'Nearest Verified Emergency Hospitals')}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/map')}>
              <Text style={styles.viewAllLink}>{t('عرض الخريطة', 'View Map')}</Text>
            </TouchableOpacity>
          </View>

          {isLoadingFacilities ? (
            <ActivityIndicator size="small" color="#0A2540" style={{ marginVertical: 20 }} />
          ) : isFacilitiesError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {t('تعذر تحميل المنشآت. يرجى إعادة المحاولة.', 'Unable to load facilities. Tap to retry.')}
              </Text>
              <TouchableOpacity onPress={() => refetchFacilities()}>
                <Text style={styles.retryLink}>{t('إعادة المحاولة', 'Retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : facilities.length === 0 ? (
            <Text style={styles.emptyText}>{t('لا توجد نتائج مطابقة لبحثك.', 'No facilities match your search.')}</Text>
          ) : (
            facilities.slice(0, 3).map((facility) => (
              <View key={facility.id} style={styles.facilityCardWrap}>
                <MedicalFacilityCard
                  nameAr={facility.nameAr}
                  nameEn={facility.nameEn}
                  type={facility.type === 'pharmacy_24_7' ? 'PHARMACY' : 'HOSPITAL'}
                  governorate={facility.governorate.toUpperCase()}
                  isOpen={facility.isOpen247}
                  emergencyServices={facility.emergencyServices}
                  distanceKm={facility.distanceKm ?? 2.5}
                  phone={facility.phone}
                  isVerified={facility.isVerified}
                  onPress={() => router.push(`/facility/${facility.id}`)}
                  onCallPhone={() => callPhoneNumber(facility.emergencyPhone || facility.phone)}
                />
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* 7. Bottom Navigation */}
      <BottomNavigation
        items={navItems}
        activeTabId="home"
        onSelectTab={(id) => {
          if (id === 'emergency') {
            handleSosTrigger();
          } else if (id === 'map') {
            router.push('/(tabs)/map');
          } else if (id === 'firstAid') {
            router.push('/(tabs)/first-aid');
          } else if (id === 'profile') {
            router.push('/(tabs)/profile');
          }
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
  civilDefenseTopBar: {
    backgroundColor: '#D32F2F',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  civilDefenseTopText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  sosCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sosTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 6,
    width: '100%',
  },
  sosSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 20,
    width: '100%',
    lineHeight: 18,
  },
  sosContainer: {
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingSosBox: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  pendingSosText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#D32F2F',
    textAlign: 'center',
  },
  activeIncidentBanner: {
    backgroundColor: '#ECFDF5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  activeIncidentText: {
    color: '#065F46',
    fontWeight: '700',
    fontSize: 13,
  },
  shortcutsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  shortcutItem: {
    alignItems: 'center',
    flex: 1,
  },
  shortcutIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  shortcutIcon: {
    fontSize: 22,
  },
  shortcutLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  searchSection: {
    marginBottom: 20,
  },
  facilitiesSection: {
    marginBottom: 16,
  },
  facilitiesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0A2540',
  },
  viewAllLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
  },
  facilityCardWrap: {
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
  retryLink: {
    color: '#0A2540',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748B',
    padding: 24,
    fontSize: 14,
  },
});
