import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppHeader, PrimaryButton, TripMap, useTheme } from '@med-rescue/ui-components';
import type {
  IncidentOperationalStatus,
  RideTracking,
} from '../../../../packages/shared-types/src/index.ts';
import { rideOfferService } from '../../src/api/rides';
import { nextTripStep } from '../../src/services/rideOfferService';

const POLL_MS = 5000;

const STATUS_LABELS: Partial<Record<IncidentOperationalStatus, { ar: string; en: string }>> = {
  ACCEPTED: { ar: 'تم القبول - استعد للانطلاق', en: 'Accepted - get ready' },
  EN_ROUTE: { ar: 'في الطريق إلى المريض', en: 'Driving to patient' },
  ARRIVED: { ar: 'عند موقع المريض', en: 'At pickup' },
  IN_PROGRESS: { ar: 'الرحلة جارية', en: 'Trip in progress' },
  COMPLETED: { ar: 'اكتملت الرحلة', en: 'Trip completed' },
  CANCELLED: { ar: 'ألغى المريض الطلب', en: 'Cancelled by patient' },
};

function openNavigation(lat: number, lng: number) {
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${lat},${lng}`
      : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  Linking.openURL(url).catch(() => undefined);
}

export default function ResponderTripScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, isRTL } = useTheme();
  const [trip, setTrip] = useState<RideTracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const res = await rideOfferService.track(id);
    if (res.ok) {
      setTrip(res.data);
      setError(null);
    } else {
      setError(t(res.messageAr, res.messageEn));
    }
  }, [id, t]);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const step = trip ? nextTripStep(trip.status) : null;

  const advance = () => {
    if (!trip || !step) return;
    const run = async () => {
      setBusy(true);
      const res = await rideOfferService.advance(trip);
      setBusy(false);
      if (!res.ok) setError(t(res.messageAr, res.messageEn));
      await load();
    };
    if (step.to === 'COMPLETED') {
      const fare = trip.estimated_fare_jod;
      Alert.alert(
        t('إنهاء الرحلة', 'Complete trip'),
        fare !== null
          ? t(
              `تأكد من استلام ${fare.toFixed(2)} د.أ نقداً من المريض.`,
              `Collect ${fare.toFixed(2)} JOD in cash.`,
            )
          : t('هل تريد إنهاء الرحلة؟', 'Complete this trip?'),
        [
          { text: t('رجوع', 'Back'), style: 'cancel' },
          { text: t('تم الاستلام وإنهاء', 'Collected, complete'), onPress: run },
        ],
      );
    } else {
      run();
    }
  };

  const align = { textAlign: isRTL ? ('right' as const) : ('left' as const) };

  if (!trip) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppHeader titleAr="الرحلة" titleEn="Trip" onBack={() => router.back()} />
        <View style={styles.center}>
          {error ? (
            <Text style={styles.error}>{error}</Text>
          ) : (
            <ActivityIndicator size="large" color="#5EEAD4" />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const onTrip = trip.status === 'IN_PROGRESS';
  const target = onTrip && trip.dropoff ? trip.dropoff : trip.pickup;
  const unitPoint =
    trip.unit && trip.unit.latitude !== null && trip.unit.longitude !== null
      ? { latitude: trip.unit.latitude, longitude: trip.unit.longitude }
      : null;
  const label = STATUS_LABELS[trip.status];
  const isEmergency = trip.service_type === 'EMERGENCY_AMBULANCE';

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader titleAr="الرحلة الحالية" titleEn="Current trip" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <TripMap
          pickup={trip.pickup}
          dropoff={trip.dropoff}
          unit={unitPoint}
          routeTarget={onTrip ? 'dropoff' : 'pickup'}
          height={240}
        />

        <View style={styles.card}>
          <Text style={[styles.status, align]}>{label ? t(label.ar, label.en) : trip.status}</Text>
          <Text style={[styles.muted, align]}>
            {isEmergency
              ? t('🚑 إسعاف طارئ', '🚑 Emergency ambulance')
              : t('🚐 نقل مريض', '🚐 Patient transport')}
            {trip.eta_minutes !== null ? `  •  ~${trip.eta_minutes} ${t('دقيقة', 'min')}` : ''}
          </Text>
          {trip.dropoff?.label && <Text style={[styles.line, align]}>🏥 {trip.dropoff.label}</Text>}
          <Text style={[styles.fare, align]}>
            💵 {t('نقداً', 'Cash')}:{' '}
            {(trip.final_fare_jod ?? trip.estimated_fare_jod)?.toFixed(2) ?? '—'} {t('د.أ', 'JOD')}
          </Text>
        </View>

        {step && (
          <TouchableOpacity
            style={styles.navBtn}
            onPress={() => openNavigation(target.latitude, target.longitude)}
            accessibilityRole="button"
          >
            <Text style={styles.navText}>
              🧭{' '}
              {onTrip
                ? t('الملاحة إلى الوجهة', 'Navigate to destination')
                : t('الملاحة إلى المريض', 'Navigate to patient')}
            </Text>
          </TouchableOpacity>
        )}

        {error && <Text style={[styles.error, align]}>{error}</Text>}

        {step ? (
          <PrimaryButton
            titleAr={step.labelAr}
            titleEn={step.labelEn}
            onPress={advance}
            disabled={busy}
            isLoading={busy}
          />
        ) : (
          <PrimaryButton
            titleAr="العودة"
            titleEn="Back to dashboard"
            onPress={() => router.replace('/(tabs)')}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0A192F' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 16, paddingBottom: 48, gap: 12 },
  card: { backgroundColor: '#112240', borderRadius: 14, padding: 14, gap: 6 },
  status: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  muted: { color: '#94A3B8', fontSize: 13 },
  line: { color: '#CBD5E1', fontSize: 14 },
  fare: { color: '#5EEAD4', fontSize: 16, fontWeight: '800' },
  navBtn: { backgroundColor: '#1E3A8A', borderRadius: 12, padding: 14, alignItems: 'center' },
  navText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  error: { color: '#FCA5A5', fontWeight: '700' },
});
