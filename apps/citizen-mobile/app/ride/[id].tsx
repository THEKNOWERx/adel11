import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AppHeader,
  PrimaryButton,
  SecondaryButton,
  TripMap,
  useTheme,
} from '@med-rescue/ui-components';
import type { RideTracking } from '../../../../packages/shared-types/src/index.ts';
import { rideService } from '../../src/api/rides';
import { ACTIVE_PHASES, PHASE_LABELS, formatJod } from '../../src/services/rideService';
import { callEmergencyCivilDefense } from '../../src/services/phoneDialer';

const POLL_MS = 3000;

const VEHICLE_LABELS: Record<string, { ar: string; en: string }> = {
  ALS_AMBULANCE: { ar: 'إسعاف متقدم', en: 'Advanced life support' },
  BLS_AMBULANCE: { ar: 'إسعاف أساسي', en: 'Basic life support' },
  PATIENT_TRANSPORT_VAN: { ar: 'مركبة نقل مرضى', en: 'Patient transport van' },
};

const PROFESSION_LABELS: Record<string, { ar: string; en: string }> = {
  PARAMEDIC: { ar: 'مسعف', en: 'Paramedic' },
  EMT: { ar: 'فني طوارئ', en: 'EMT' },
  NURSE: { ar: 'ممرض/ة', en: 'Nurse' },
  PHYSICIAN: { ar: 'طبيب', en: 'Physician' },
  CERTIFIED_VOLUNTEER: { ar: 'متطوع معتمد', en: 'Certified volunteer' },
};

const CANCEL_REASONS = [
  { ar: 'لم أعد بحاجة للخدمة', en: 'No longer needed' },
  { ar: 'وجدت وسيلة نقل أخرى', en: 'Found other transport' },
  { ar: 'الانتظار طويل', en: 'Waiting too long' },
];

export default function RideTrackingScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, isRTL } = useTheme();

  const [ride, setRide] = useState<RideTracking | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [ratingSent, setRatingSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const res = await rideService.track(id);
    if (res.ok) {
      setRide(res.data);
      setIsDemo(res.isDemo);
      setError(null);
      if (res.data.citizen_rating) setRatingSent(true);
    } else {
      setError(t(res.messageAr, res.messageEn));
    }
  }, [id, t]);

  useEffect(() => {
    load();
    timer.current = setInterval(load, POLL_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [load]);

  useEffect(() => {
    if (ride && !ACTIVE_PHASES.has(ride.phase) && timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, [ride]);

  const cancel = () => {
    if (!ride) return;
    Alert.alert(
      t('إلغاء الطلب', 'Cancel request'),
      t('لماذا تريد الإلغاء؟', 'Why are you cancelling?'),
      [
        ...CANCEL_REASONS.map((r) => ({
          text: t(r.ar, r.en),
          onPress: async () => {
            setBusy(true);
            const res = await rideService.cancel(ride.incident_id, r.en);
            setBusy(false);
            if (!res.ok) setError(t(res.messageAr, res.messageEn));
            load();
          },
        })),
        { text: t('رجوع', 'Back'), style: 'cancel' as const },
      ],
    );
  };

  const sendRating = async () => {
    if (!ride || rating < 1) return;
    setBusy(true);
    const res = await rideService.rate(ride.incident_id, rating);
    setBusy(false);
    if (res.ok) setRatingSent(true);
    else setError(t(res.messageAr, res.messageEn));
  };

  const align = { textAlign: isRTL ? ('right' as const) : ('left' as const) };
  const row = { flexDirection: isRTL ? ('row-reverse' as const) : ('row' as const) };

  if (!ride) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppHeader titleAr="طلبك" titleEn="Your request" onBack={() => router.replace('/(tabs)')} />
        <View style={styles.center}>
          {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator size="large" />}
        </View>
      </SafeAreaView>
    );
  }

  const phase = PHASE_LABELS[ride.phase];
  const unitPoint =
    ride.unit && ride.unit.latitude !== null && ride.unit.longitude !== null
      ? { latitude: ride.unit.latitude, longitude: ride.unit.longitude }
      : null;
  const canCancel =
    ride.phase === 'SEARCHING' || ride.phase === 'MATCHED' || ride.phase === 'ARRIVING';
  const isEmergency = ride.service_type === 'EMERGENCY_AMBULANCE';

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader titleAr="طلبك" titleEn="Your request" onBack={() => router.replace('/(tabs)')} />
      {(isDemo || ride.is_simulated) && (
        <View style={styles.demoBanner}>
          <Text style={styles.demoText}>
            {isDemo
              ? t('وضع تجريبي: لا توجد سيارة حقيقية', 'Demo mode: no real vehicle')
              : t(
                  'بيئة محاكاة - ليست بديلاً عن 911',
                  'Simulation environment - not a 911 substitute',
                )}
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        <TripMap
          pickup={ride.pickup}
          dropoff={ride.dropoff}
          unit={unitPoint}
          routeTarget={ride.phase === 'ON_TRIP' ? 'dropoff' : 'pickup'}
          searching={ride.phase === 'SEARCHING'}
          height={260}
        />

        <View style={styles.card}>
          <Text style={[styles.phase, align]}>{t(phase.ar, phase.en)}</Text>
          {ride.eta_minutes !== null && ACTIVE_PHASES.has(ride.phase) && (
            <Text style={[styles.eta, align]}>
              {ride.phase === 'ON_TRIP'
                ? t(
                    `الوصول للوجهة خلال ~${ride.eta_minutes} دقيقة`,
                    `Arriving at destination in ~${ride.eta_minutes} min`,
                  )
                : t(`تصلك خلال ~${ride.eta_minutes} دقيقة`, `Arriving in ~${ride.eta_minutes} min`)}
            </Text>
          )}
          {ride.phase === 'SEARCHING' && (
            <Text style={[styles.muted, align]}>
              {t(
                'نرسل طلبك لأقرب وحدة متاحة. إذا لم تقبل خلال 30 ثانية ننتقل للوحدة التالية.',
                'We offer your request to the nearest unit, moving to the next one after 30 seconds.',
              )}
            </Text>
          )}
          {ride.scheduled_for && ride.phase === 'SEARCHING' && (
            <Text style={[styles.muted, align]}>
              🕒 {t('موعد الخدمة: ', 'Scheduled: ')}
              {new Date(ride.scheduled_for).toLocaleString(isRTL ? 'ar-JO' : 'en-GB')}
            </Text>
          )}
        </View>

        {ride.unit && (
          <View style={[styles.card, row, styles.unitCard]}>
            <Text style={styles.unitIcon}>
              {ride.service_type === 'EMERGENCY_AMBULANCE' ? '🚑' : '🚐'}
            </Text>
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={[styles.unitName, align]}>
                {ride.unit.display_name} •{' '}
                {t(
                  PROFESSION_LABELS[ride.unit.profession]?.ar ?? ride.unit.profession,
                  PROFESSION_LABELS[ride.unit.profession]?.en ?? ride.unit.profession,
                )}
              </Text>
              {ride.unit.vehicle_type && (
                <Text style={[styles.muted, align]}>
                  {t(
                    VEHICLE_LABELS[ride.unit.vehicle_type]?.ar ?? '',
                    VEHICLE_LABELS[ride.unit.vehicle_type]?.en ?? '',
                  )}
                </Text>
              )}
              {(ride.unit.organization_name_ar || ride.unit.organization_name_en) && (
                <Text style={[styles.muted, align]}>
                  {t(ride.unit.organization_name_ar ?? '', ride.unit.organization_name_en ?? '')}
                </Text>
              )}
            </View>
            {ride.unit.vehicle_plate && (
              <View style={styles.plate}>
                <Text style={styles.plateText}>{ride.unit.vehicle_plate}</Text>
              </View>
            )}
          </View>
        )}

        <View style={[styles.card, row, styles.between]}>
          <Text style={styles.label}>💵 {t('الدفع نقداً', 'Cash')}</Text>
          <Text style={styles.price}>
            {formatJod(ride.final_fare_jod ?? ride.estimated_fare_jod)}
            {ride.final_fare_jod === null ? t(' (تقديري)', ' (est.)') : ''}
          </Text>
        </View>

        {ride.dropoff?.label && (
          <View style={styles.card}>
            <Text style={[styles.label, align]}>🏥 {t('الوجهة', 'Destination')}</Text>
            <Text style={[styles.value, align]}>{ride.dropoff.label}</Text>
          </View>
        )}

        {ride.phase === 'COMPLETED' && (
          <View style={styles.card}>
            <Text style={[styles.phase, align]}>
              {ratingSent
                ? t('شكراً لتقييمك 🙏', 'Thanks for your rating 🙏')
                : t('قيّم الخدمة', 'Rate the service')}
            </Text>
            <View style={[row, styles.stars]}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  disabled={ratingSent}
                  onPress={() => setRating(n)}
                  accessibilityRole="button"
                  accessibilityLabel={t(`${n} نجوم`, `${n} stars`)}
                >
                  <Text style={styles.star}>
                    {n <= (ratingSent ? (ride.citizen_rating ?? rating) : rating) ? '★' : '☆'}
                  </Text>
                </Pressable>
              ))}
            </View>
            {!ratingSent && (
              <PrimaryButton
                titleAr="إرسال التقييم"
                titleEn="Submit rating"
                onPress={sendRating}
                disabled={rating < 1 || busy}
                isLoading={busy}
              />
            )}
          </View>
        )}

        {error && <Text style={[styles.error, align]}>{error}</Text>}

        {(isEmergency || ride.phase === 'SEARCHING') && ACTIVE_PHASES.has(ride.phase) && (
          <Pressable style={[styles.sosBar, row]} onPress={callEmergencyCivilDefense}>
            <Text style={styles.sosText}>
              {t('تدهورت الحالة؟ اتصل بـ 911', 'Condition worsening? Call 911')}
            </Text>
            <Text style={styles.sosText}>📞 911</Text>
          </Pressable>
        )}

        {canCancel && (
          <SecondaryButton
            titleAr="إلغاء الطلب"
            titleEn="Cancel request"
            onPress={cancel}
            disabled={busy}
          />
        )}

        {!ACTIVE_PHASES.has(ride.phase) && (
          <PrimaryButton
            titleAr="العودة للرئيسية"
            titleEn="Back to home"
            onPress={() => router.replace('/(tabs)')}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 16, paddingBottom: 48, gap: 12 },
  demoBanner: { backgroundColor: '#FEF3C7', padding: 8 },
  demoText: { color: '#92400E', textAlign: 'center', fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  phase: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  eta: { fontSize: 15, fontWeight: '700', color: '#0F766E' },
  label: { fontSize: 13, fontWeight: '700', color: '#334155' },
  value: { fontSize: 15, color: '#0F172A' },
  muted: { fontSize: 12, color: '#64748B' },
  unitCard: { alignItems: 'center' },
  unitIcon: { fontSize: 36 },
  unitName: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  plate: {
    borderWidth: 2,
    borderColor: '#0F172A',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
  },
  plateText: { fontWeight: '800', color: '#0F172A', letterSpacing: 1 },
  between: { justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 16, fontWeight: '800', color: '#0F766E' },
  stars: { justifyContent: 'center', gap: 8, marginVertical: 8 },
  star: { fontSize: 36, color: '#F59E0B' },
  sosBar: {
    backgroundColor: '#D32F2F',
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sosText: { color: '#FFFFFF', fontWeight: '800' },
  error: { color: '#B91C1C', fontWeight: '700' },
});
