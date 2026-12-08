import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme, AppHeader, PrimaryButton } from '@med-rescue/ui-components';
import { useFacility } from '../../src/api/useFacilities';
import { callPhoneNumber } from '../../src/services/phoneDialer';

export default function FacilityDetailsScreen() {
  const { t, isRTL } = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const facilityId = params.id || 'fac-juh-amman';

  const { data: facility, isLoading, isError } = useFacility(facilityId);

  const openInMaps = () => {
    if (!facility) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${facility.latitude},${facility.longitude}`;
    Linking.openURL(url);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
        <AppHeader
          titleAr="تفاصيل المنشأة"
          titleEn="Facility Details"
          onBack={() => router.back()}
        />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0A2540" />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !facility) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
        <AppHeader
          titleAr="تفاصيل المنشأة"
          titleEn="Facility Details"
          onBack={() => router.back()}
        />
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>
            {t('المنشأة الطبية غير موجودة', 'Healthcare facility not found')}
          </Text>
          <PrimaryButton titleAr="رجوع" titleEn="Back" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr={facility.nameAr}
        titleEn={facility.nameEn}
        subtitleAr={`محافظة ${facility.governorate}`}
        subtitleEn={`${facility.governorate} Governorate`}
        onBack={() => router.back()}
        showCall911
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Verification & 24/7 Badge Banner */}
        <View style={styles.statusBanner}>
          <View style={styles.badgeRow}>
            {facility.isVerified && (
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedText}>
                  ✓ {t('منشأة معتمدة رسمياً', 'Officially Verified')}
                </Text>
              </View>
            )}
            {facility.isOpen247 && (
              <View style={styles.openBadge}>
                <Text style={styles.openText}>● {t('طوارئ 24/7', '24/7 Emergency')}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Facility Info Card */}
        <View style={styles.card}>
          <Text style={[styles.facilityName, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t(facility.nameAr, facility.nameEn)}
          </Text>

          <Text style={[styles.facilityAddress, { textAlign: isRTL ? 'right' : 'left' }]}>
            📍 {t(facility.addressAr, facility.addressEn)}
          </Text>

          <View style={styles.divider} />

          {/* Emergency Capabilities */}
          <Text style={[styles.sectionHeading, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('الخدمات والإمكانات الإسعافية', 'Emergency Capabilities')}
          </Text>

          <View style={styles.capabilitiesList}>
            <View style={styles.capabilityItem}>
              <Text style={styles.capCheck}>✓</Text>
              <Text style={styles.capLabel}>
                {t('قسم طوارئ واستقبال حوادث مجهز بالكامل', 'Fully equipped Emergency Department')}
              </Text>
            </View>
            <View style={styles.capabilityItem}>
              <Text style={styles.capCheck}>✓</Text>
              <Text style={styles.capLabel}>
                {t(
                  'وحدة عناية حثيثة (ICU) وإنعاش قلبي',
                  'Intensive Care Unit (ICU) & Resuscitation',
                )}
              </Text>
            </View>
            <View style={styles.capabilityItem}>
              <Text style={styles.capCheck}>✓</Text>
              <Text style={styles.capLabel}>
                {t(
                  'طاقم طبي وتمريضي مناوب على مدار الساعة',
                  '24/7 On-Call Medical & Nursing Staff',
                )}
              </Text>
            </View>
          </View>
        </View>

        {/* Contact & Dispatch Action Card */}
        <View style={styles.card}>
          <Text style={[styles.sectionHeading, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('أرقام الاتصال المباشر', 'Direct Contact Numbers')}
          </Text>

          {facility.emergencyPhone && (
            <TouchableOpacity
              style={styles.emergencyCallBtn}
              onPress={() => callPhoneNumber(facility.emergencyPhone!)}
            >
              <Text style={styles.callBtnIcon}>🚨</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.emergencyCallLabel}>
                  {t('طوارئ المستشفى المباشر', 'Hospital Direct Emergency Line')}
                </Text>
                <Text style={styles.emergencyCallNum}>{facility.emergencyPhone}</Text>
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.standardCallBtn}
            onPress={() => callPhoneNumber(facility.phone)}
          >
            <Text style={styles.callBtnIcon}>📞</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.standardCallLabel}>
                {t('المقسم الرئيسي', 'General Reception')}
              </Text>
              <Text style={styles.standardCallNum}>{facility.phone}</Text>
            </View>
          </TouchableOpacity>

          <View style={{ marginTop: 16 }}>
            <PrimaryButton
              titleAr="فتح المسار في خرائط جوجل"
              titleEn="Open Directions in Google Maps"
              onPress={openInMaps}
            />
          </View>
        </View>
      </ScrollView>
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
    paddingBottom: 40,
    backgroundColor: '#F8FAFC',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: '#DC2626',
    marginBottom: 16,
    fontWeight: '600',
  },
  statusBanner: {
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  verifiedBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  verifiedText: {
    color: '#065F46',
    fontWeight: '700',
    fontSize: 12,
  },
  openBadge: {
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0284C7',
  },
  openText: {
    color: '#0369A1',
    fontWeight: '700',
    fontSize: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  facilityName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 8,
  },
  facilityAddress: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0A2540',
    marginBottom: 14,
  },
  capabilitiesList: {
    gap: 10,
  },
  capabilityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  capCheck: {
    color: '#0D9488',
    fontWeight: 'bold',
    fontSize: 16,
  },
  capLabel: {
    fontSize: 14,
    color: '#334155',
    flex: 1,
  },
  emergencyCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  callBtnIcon: {
    fontSize: 24,
  },
  emergencyCallLabel: {
    fontSize: 12,
    color: '#991B1B',
    fontWeight: '600',
  },
  emergencyCallNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#D32F2F',
  },
  standardCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    padding: 14,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  standardCallLabel: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  standardCallNum: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0A2540',
  },
});
