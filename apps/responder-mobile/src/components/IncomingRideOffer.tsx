import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@med-rescue/ui-components';
import type { RideDispatchOffer } from '../../../../packages/shared-types/src/index.ts';
import { rideOfferService } from '../api/rides';
import { liveOffers, offerSecondsLeft } from '../services/rideOfferService';

const POLL_MS = 4000;

/**
 * Shows the nearest pending transport offer with a live countdown (Uber/Jeeny style).
 * Polls only while the responder is on duty.
 */
export function IncomingRideOffer({ isOnDuty }: { isOnDuty: boolean }) {
  const router = useRouter();
  const { t, isRTL } = useTheme();
  const [offers, setOffers] = useState<RideDispatchOffer[]>([]);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await rideOfferService.listPending();
    if (res.ok) {
      setOffers((prev) => {
        const known = new Set(prev.map((o) => o.offer_id));
        if (res.data.some((o) => !known.has(o.offer_id))) Vibration.vibrate([0, 400, 200, 400]);
        return res.data;
      });
    }
  }, []);

  useEffect(() => {
    if (!isOnDuty) {
      setOffers([]);
      return undefined;
    }
    refresh();
    const poll = setInterval(refresh, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [isOnDuty, refresh]);

  const offer = liveOffers(offers, now)[0];
  if (!isOnDuty || !offer) return null;

  const secondsLeft = offerSecondsLeft(offer, now);
  const isEmergency = offer.service_type === 'EMERGENCY_AMBULANCE';
  const align = { textAlign: isRTL ? ('right' as const) : ('left' as const) };
  const row = { flexDirection: isRTL ? ('row-reverse' as const) : ('row' as const) };

  const accept = async () => {
    setBusy(true);
    setError(null);
    const res = await rideOfferService.accept(offer.offer_id);
    setBusy(false);
    if (res.ok) {
      setOffers([]);
      router.push({ pathname: '/trip/[id]', params: { id: res.data.incident_id } });
    } else {
      setError(t(res.messageAr, res.messageEn));
      refresh();
    }
  };

  const decline = async () => {
    setBusy(true);
    await rideOfferService.decline(offer.offer_id);
    setBusy(false);
    setOffers((prev) => prev.filter((o) => o.offer_id !== offer.offer_id));
  };

  return (
    <View style={[styles.card, { borderColor: isEmergency ? '#EF4444' : '#14B8A6' }]}>
      <View style={[row, styles.between]}>
        <Text style={[styles.title, align]}>
          {isEmergency ? '🚑 ' : '🚐 '}
          {isEmergency
            ? t('طلب إسعاف طارئ', 'Emergency ambulance')
            : t('طلب نقل مريض', 'Patient transport')}
        </Text>
        <View style={[styles.timer, secondsLeft <= 10 && styles.timerUrgent]}>
          <Text style={styles.timerText}>{secondsLeft}s</Text>
        </View>
      </View>

      <Text style={[styles.line, align]}>
        📍 {t('المسافة إلى المريض', 'Distance to patient')}:{' '}
        {offer.distance_to_pickup_km.toFixed(1)} {t('كم', 'km')}
      </Text>
      {offer.dropoff?.label && (
        <Text style={[styles.line, align]}>
          🏥 {t('الوجهة', 'Destination')}: {offer.dropoff.label}
          {offer.trip_distance_km !== null && offer.trip_distance_km !== undefined
            ? ` (${offer.trip_distance_km.toFixed(1)} ${t('كم', 'km')})`
            : ''}
        </Text>
      )}
      {offer.estimated_fare_jod !== null && offer.estimated_fare_jod !== undefined && (
        <Text style={[styles.fare, align]}>
          💵 {t('الأجرة التقديرية نقداً', 'Estimated cash fare')}:{' '}
          {offer.estimated_fare_jod.toFixed(2)} {t('د.أ', 'JOD')}
        </Text>
      )}
      {offer.notes && <Text style={[styles.notes, align]}>📝 {offer.notes}</Text>}
      {error && <Text style={[styles.error, align]}>{error}</Text>}

      <View style={[row, styles.actions]}>
        <TouchableOpacity
          style={[styles.btn, styles.decline]}
          onPress={decline}
          disabled={busy}
          accessibilityRole="button"
        >
          <Text style={styles.btnText}>{t('رفض', 'Decline')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.accept]}
          onPress={accept}
          disabled={busy}
          accessibilityRole="button"
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.btnText}>{t('قبول', 'Accept')}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#112240',
    borderRadius: 16,
    borderWidth: 2,
    padding: 16,
    gap: 8,
    marginBottom: 16,
  },
  between: { justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', flex: 1 },
  timer: {
    backgroundColor: '#0F766E',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  timerUrgent: { backgroundColor: '#DC2626' },
  timerText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  line: { color: '#CBD5E1', fontSize: 14 },
  fare: { color: '#5EEAD4', fontSize: 15, fontWeight: '800' },
  notes: { color: '#94A3B8', fontSize: 13 },
  error: { color: '#FCA5A5', fontWeight: '700' },
  actions: { gap: 10, marginTop: 6 },
  btn: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  accept: { backgroundColor: '#10B981' },
  decline: { backgroundColor: '#475569' },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
});
