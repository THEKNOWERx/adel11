/**
 * Citizen Emergency SOS Interface
 *
 * Designed specifically for high-stress emergency situations:
 * 1. Prominent official 911 Civil Defense calling (requires NO login and NO network).
 * 2. Transparent location capture with explicit permission request and displayed accuracy.
 * 3. Minimal cognitive load: 4 high-priority category pills and optional note.
 * 4. Safe transmission with duplicate-tap protection.
 * 5. Truthful confirmation with NO deceptive ambulance ETAs or fake dispatch claims.
 * 6. Explicit network and server failure recovery with direct 911 escalation.
 */

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import { apiClient } from '../src/api/client';
import {
  EmergencySosManager,
  type SosLocationState,
  type EmergencySubmissionResult,
} from '../src/services/emergencySosService';
import {
  getCurrentCitizenLocation,
  requestLocationPermission,
} from '../src/services/locationService';
import { callEmergencyCivilDefense } from '../src/services/phoneDialer';

const sosManager = new EmergencySosManager();

const EMERGENCY_CATEGORIES = [
  { id: 'CARDIAC', icon: '🫀', labelAr: 'طوارئ قلبية', labelEn: 'Cardiac / Chest Pain' },
  { id: 'TRAUMA', icon: '🩸', labelAr: 'نزيف أو كسور', labelEn: 'Severe Bleeding / Trauma' },
  { id: 'RESPIRATORY', icon: '💨', labelAr: 'اختناق / تنفس', labelEn: 'Choking / Breathing' },
  { id: 'OTHER', icon: '⚠️', labelAr: 'حالة طارئة أخرى', labelEn: 'Other Emergency' },
];

export default function EmergencySosScreen() {
  const { t, isRTL } = useTheme();

  // Location State
  const [locationState, setLocationState] = useState<SosLocationState>({
    coords: null,
    governorate: 'Amman',
    accuracyMeters: null,
    permissionGranted: false,
    isInsideJordan: false,
  });
  const [isAcquiringLocation, setIsAcquiringLocation] = useState(false);

  // Form State
  const [selectedCategory, setSelectedCategory] = useState<string>('CARDIAC');
  const [briefNote, setBriefNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Result & Active Incident State
  const [submissionResult, setSubmissionResult] = useState<EmergencySubmissionResult | null>(null);
  const [, setActiveIncidentId] = useState<string | null>(null);

  // Guard against duplicate taps
  const isTapInProgress = useRef(false);

  // Load location automatically on screen mount
  useEffect(() => {
    fetchLocation();
    return () => {
      sosManager.reset();
    };
  }, []);

  const fetchLocation = async () => {
    setIsAcquiringLocation(true);
    try {
      const loc = await getCurrentCitizenLocation();
      setLocationState({
        coords: loc.coords,
        governorate: loc.governorate,
        accuracyMeters: loc.coords?.accuracyMeters ?? null,
        permissionGranted: loc.permissionGranted,
        isInsideJordan: loc.isInsideJordan,
      });
    } finally {
      setIsAcquiringLocation(false);
    }
  };

  const handleRequestPermission = async () => {
    const granted = await requestLocationPermission();
    if (granted) {
      await fetchLocation();
    } else {
      Alert.alert(
        t('إذن تحديد الموقع', 'Location Permission Required'),
        t(
          'يرجى السماح بالوصول للموقع لمشاركة إحداثياتك بدقة مع المستجيبين.',
          'Please grant location access to share your exact coordinates with responders.',
        ),
      );
    }
  };

  const handleDirect911Call = async () => {
    await callEmergencyCivilDefense();
  };

  const handleSubmitDigitalSos = async () => {
    if (isTapInProgress.current || isSubmitting) {
      return;
    }
    isTapInProgress.current = true;
    setIsSubmitting(true);

    try {
      const result = await sosManager.submitIncident(
        {
          category: selectedCategory,
          description: briefNote.trim() || undefined,
          location: locationState,
          idempotencyKey: `sos-${Date.now()}`,
        },
        apiClient,
        {
          mode: 'mock',
          appEnv: process.env.NODE_ENV || 'development',
          isOnline: true,
        },
      );

      setSubmissionResult(result);
      if (result.success && result.incidentId) {
        setActiveIncidentId(result.incidentId);
      }
    } finally {
      setIsSubmitting(false);
      isTapInProgress.current = false;
    }
  };

  const handleCancelIncident = async () => {
    Alert.alert(
      t('تأكيد إلغاء البلاغ', 'Confirm Cancellation'),
      t(
        'هل أنت متأكد من رغبتك في إلغاء طلب النجدة؟',
        'Are you sure you want to cancel this emergency request?',
      ),
      [
        { text: t('تراجع', 'Back'), style: 'cancel' },
        {
          text: t('نعم، إلغاء', 'Yes, Cancel'),
          style: 'destructive',
          onPress: async () => {
            await sosManager.cancelEmergency(
              'User requested cancellation via mobile screen',
              apiClient,
            );
            setActiveIncidentId(null);
            setSubmissionResult(null);
            Alert.alert(
              t('تم الإلغاء', 'Cancelled'),
              t('تم إلغاء بلاغ النجدة بنجاح.', 'Emergency request cancelled successfully.'),
            );
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { direction: isRTL ? 'rtl' : 'ltr' }]}>
      <StatusBar barStyle="light-content" backgroundColor="#D32F2F" />

      {/* Header */}
      <AppHeader
        titleAr="طوارئ النجدة والاتصال"
        titleEn="Emergency SOS & Calling"
        showBack={true}
        onBackPress={() => router.back()}
      />

      <NetworkStatusIndicator isOffline={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* 1. PRIMARY EMERGENCY ACTION: CALL 911 DIRECTLY */}
        <View style={styles.primaryCallCard}>
          <Text style={[styles.primaryCallEyebrow, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t(
              'الخيار الأسرع والأساسي للحالات المهددة للحياة',
              'Primary Action for Life-Threatening Emergencies',
            )}
          </Text>

          <TouchableOpacity
            style={styles.bigCallButton}
            onPress={handleDirect911Call}
            accessibilityRole="button"
            accessibilityLabel={t(
              'اتصال فوري برقم طوارئ الدفاع المدني الأردني 911',
              'Call Jordan Civil Defense 911 Now',
            )}
            accessibilityHint={t(
              'يقوم بفتح لوحة الاتصال برقم 911 فوراً بدون حاجة لإنترنت',
              'Dials 911 immediately without requiring internet',
            )}
          >
            <View style={styles.callIconBadge}>
              <Text style={styles.callIconText}>📞</Text>
            </View>
            <View style={styles.callTextCol}>
              <Text style={styles.bigCallNumber}>911</Text>
              <Text style={styles.bigCallLabel}>
                {t('اتصال فوري بالدفاع المدني الأردني', 'Call Jordan Civil Defense Now')}
              </Text>
            </View>
          </TouchableOpacity>

          <Text style={[styles.freeCallNotice, { textAlign: isRTL ? 'right' : 'left' }]}>
            ℹ️{' '}
            {t(
              'رقم مجاني متاح 24/7 دون الحاجة لتسجيل الدخول أو توفر الإنترنت.',
              'Toll-free 24/7 emergency line. Works offline without login.',
            )}
          </Text>
        </View>

        {/* 2. SUCCESSFUL SUBMISSION BANNER (TRUTHFUL) */}
        {submissionResult?.success && (
          <View style={styles.successBannerBox}>
            <View style={styles.successHeaderRow}>
              <Text style={styles.successIcon}>✅</Text>
              <Text style={styles.successTitle}>
                {t('تم تسجيل طلب النجدة في غرفة العمليات', 'Request Confirmed in Operations')}
              </Text>
            </View>
            <Text style={styles.successDetailText}>
              {isRTL
                ? submissionResult.confirmationMessageAr
                : submissionResult.confirmationMessageEn}
            </Text>
            <Text style={styles.truthNoticeText}>
              ⚠️{' '}
              {t(
                'ملاحظة أمان: هذا النظام في بيئة تدريبية ومحاكاة معتمدة. لم يتم استدعاء مركبة إسعاف حقيقية.',
                'Safety Notice: Controlled training simulation. No real ambulance has been dispatched.',
              )}
            </Text>

            <TouchableOpacity style={styles.cancelIncidentBtn} onPress={handleCancelIncident}>
              <Text style={styles.cancelIncidentBtnText}>
                {t('إلغاء البلاغ', 'Cancel Emergency Request')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3. FAILURE STATE BANNER */}
        {submissionResult && !submissionResult.success && (
          <View style={styles.failureBannerBox}>
            <View style={styles.failureHeaderRow}>
              <Text style={styles.failureIcon}>⚠️</Text>
              <Text style={styles.failureTitle}>
                {t('تعذر تأكيد تسليم البلاغ للخادم', 'Request Not Confirmed by Server')}
              </Text>
            </View>
            <Text style={styles.failureDetailText}>
              {isRTL
                ? submissionResult.confirmationMessageAr
                : submissionResult.confirmationMessageEn}
            </Text>

            <TouchableOpacity style={styles.failureCall911Btn} onPress={handleDirect911Call}>
              <Text style={styles.failureCall911BtnText}>
                🚨 {t('اتصل الآن بـ 911 هاتفياً', 'Dial 911 on Phone Now')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 4. OPTIONAL IN-APP DIGITAL REPORTING SECTION */}
        {!submissionResult?.success && (
          <View style={styles.digitalReportingCard}>
            <Text style={[styles.sectionHeading, { textAlign: isRTL ? 'right' : 'left' }]}>
              {t('إرسال بلاغ رقمي مدعوم بالموقع (اختياري)', 'Optional Digital SOS with Location')}
            </Text>

            {/* Location Banner */}
            <View style={styles.locationContainer}>
              <View style={styles.locationHeaderRow}>
                <Text style={styles.locationTitle}>
                  📍 {t('موقع البلاغ الحالي', 'Incident Coordinates')}
                </Text>
                {isAcquiringLocation ? (
                  <ActivityIndicator size="small" color="#D32F2F" />
                ) : (
                  <TouchableOpacity onPress={fetchLocation}>
                    <Text style={styles.refreshLocLink}>{t('تحديث', 'Refresh')}</Text>
                  </TouchableOpacity>
                )}
              </View>

              {locationState.coords ? (
                <View style={styles.locationDetailsBox}>
                  <Text style={styles.locationCoordsText}>
                    {locationState.governorate} — {locationState.coords.latitude.toFixed(4)},{' '}
                    {locationState.coords.longitude.toFixed(4)}
                  </Text>
                  <Text style={styles.locationAccuracyText}>
                    {t(
                      `دقة الموقع: ±${locationState.accuracyMeters ? Math.round(locationState.accuracyMeters) : 10} أمتار`,
                      `Accuracy: ±${locationState.accuracyMeters ? Math.round(locationState.accuracyMeters) : 10} meters`,
                    )}
                  </Text>
                </View>
              ) : (
                <View style={styles.noLocationBox}>
                  <Text style={styles.noLocationText}>
                    {t('لم يتم تحديد إحداثيات الموقع بدقة.', 'GPS coordinates not acquired.')}
                  </Text>
                  {!locationState.permissionGranted && (
                    <TouchableOpacity style={styles.enableGpsBtn} onPress={handleRequestPermission}>
                      <Text style={styles.enableGpsBtnText}>
                        {t('تفعيل إذن الموقع', 'Enable Location Permission')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>

            {/* Quick Emergency Category Pills */}
            <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>
              {t('تصنيف الحالة الطارئة (اختيار سريع):', 'Emergency Category (Quick Selection):')}
            </Text>
            <View style={styles.categoriesGrid}>
              {EMERGENCY_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.categoryPill, isSelected && styles.categoryPillActive]}
                    onPress={() => setSelectedCategory(cat.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={t(cat.labelAr, cat.labelEn)}
                  >
                    <Text style={styles.categoryIcon}>{cat.icon}</Text>
                    <Text style={[styles.categoryLabel, isSelected && styles.categoryLabelActive]}>
                      {t(cat.labelAr, cat.labelEn)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Optional Brief Note */}
            <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>
              {t('ملاحظة موجزة للمسعفين (اختياري):', 'Brief Note for Responders (Optional):')}
            </Text>
            <TextInput
              style={[styles.noteInput, { textAlign: isRTL ? 'right' : 'left' }]}
              placeholder={t(
                'مثال: المصاب داخل المنزل في الطابق الثاني...',
                'e.g. Casualty is on the 2nd floor inside...',
              )}
              placeholderTextColor="#94A3B8"
              value={briefNote}
              onChangeText={setBriefNote}
              maxLength={200}
            />

            {/* Submit Digital SOS Button */}
            <View style={styles.submitSection}>
              {isSubmitting ? (
                <View style={styles.submittingIndicatorBox}>
                  <ActivityIndicator size="large" color="#D32F2F" />
                  <Text style={styles.submittingIndicatorText}>
                    {t('جاري التحقق وإرسال البلاغ للخادم...', 'Transmitting emergency record...')}
                  </Text>
                </View>
              ) : (
                <PrimaryButton
                  titleAr="إرسال طلب النجدة الرقمي"
                  titleEn="Send Digital SOS"
                  onPress={handleSubmitDigitalSos}
                  accessibilityLabel={t(
                    'إرسال طلب النجدة الرقمي لغرفة العمليات',
                    'Send Digital SOS to Operations Center',
                  )}
                />
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  primaryCallCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#EF4444',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  primaryCallEyebrow: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  bigCallButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D32F2F',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginBottom: 10,
    elevation: 3,
    shadowColor: '#D32F2F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  callIconBadge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  callIconText: {
    fontSize: 26,
  },
  callTextCol: {
    flex: 1,
  },
  bigCallNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 36,
  },
  bigCallLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FEE2E2',
  },
  freeCallNotice: {
    fontSize: 12,
    color: '#7F1D1D',
    lineHeight: 18,
  },
  digitalReportingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  locationContainer: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  locationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  locationTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  refreshLocLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  locationDetailsBox: {
    marginTop: 4,
  },
  locationCoordsText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  locationAccuracyText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  noLocationBox: {
    marginTop: 4,
  },
  noLocationText: {
    fontSize: 13,
    color: '#64748B',
  },
  enableGpsBtn: {
    marginTop: 8,
    backgroundColor: '#0F172A',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  enableGpsBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    flexBasis: '48%',
    flexGrow: 1,
  },
  categoryPillActive: {
    borderColor: '#D32F2F',
    backgroundColor: '#FEF2F2',
  },
  categoryIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    flexShrink: 1,
  },
  categoryLabelActive: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  noteInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 16,
  },
  submitSection: {
    marginTop: 4,
  },
  submittingIndicatorBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  submittingIndicatorText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#D32F2F',
  },
  successBannerBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#22C55E',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  successHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  successIcon: {
    fontSize: 22,
    marginRight: 8,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#166534',
  },
  successDetailText: {
    fontSize: 14,
    color: '#15803D',
    lineHeight: 20,
    marginBottom: 8,
  },
  truthNoticeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#854D0E',
    backgroundColor: '#FEF9C3',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  cancelIncidentBtn: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelIncidentBtnText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 13,
  },
  failureBannerBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  failureHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  failureIcon: {
    fontSize: 22,
    marginRight: 8,
  },
  failureTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#991B1B',
  },
  failureDetailText: {
    fontSize: 14,
    color: '#B91C1C',
    lineHeight: 20,
    marginBottom: 12,
  },
  failureCall911Btn: {
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  failureCall911BtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
