import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader, PrimaryButton, TripMap, useTheme } from '@med-rescue/ui-components';
import type {
  MedicalServiceType,
  RideFareEstimate,
  RideGeoPoint,
} from '../../../../packages/shared-types/src/index.ts';
import { rideService } from '../../src/api/rides';
import { SERVICE_OPTIONS, formatJod } from '../../src/services/rideService';
import { getCurrentCitizenLocation, calculateDistanceKm } from '../../src/services/locationService';
import { VERIFIED_JORDAN_FACILITIES } from '../../src/data/jordanFacilitiesData';
import { callEmergencyCivilDefense } from '../../src/services/phoneDialer';

type ScheduleChoice = 'NOW' | 'IN_1H' | 'IN_3H' | 'TOMORROW_9';

const SCHEDULE_OPTIONS: Array<{ id: ScheduleChoice; ar: string; en: string }> = [
  { id: 'NOW', ar: 'الآن', en: 'Now' },
  { id: 'IN_1H', ar: 'بعد ساعة', en: 'In 1 hour' },
  { id: 'IN_3H', ar: 'بعد 3 ساعات', en: 'In 3 hours' },
  { id: 'TOMORROW_9', ar: 'غداً 9 صباحاً', en: 'Tomorrow 9 AM' },
];

function scheduledIso(choice: ScheduleChoice): string | null {
  const d = new Date();
  if (choice === 'NOW') return null;
  if (choice === 'IN_1H') d.setHours(d.getHours() + 1);
  if (choice === 'IN_3H') d.setHours(d.getHours() + 3);
  if (choice === 'TOMORROW_9') {
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
  }
  return d.toISOString();
}

export default function RideRequestScreen() {
  const router = useRouter();
  const { t, isRTL } = useTheme();

  const [pickup, setPickup] = useState<RideGeoPoint | null>(null);
  const [governorate, setGovernorate] = useState('Amman');
  const [serviceType, setServiceType] = useState<MedicalServiceType>('EMERGENCY_AMBULANCE');
  const [dropoffId, setDropoffId] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<ScheduleChoice>('NOW');
  const [notes, setNotes] = useState('');
  const [estimate, setEstimate] = useState<RideFareEstimate | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCurrentCitizenLocation().then((loc) => {
      const coords = loc.coords ?? { latitude: 31.9539, longitude: 35.9106 };
      setPickup({
        latitude: coords.latitude,
        longitude: coords.longitude,
        label: t('موقعي الحالي', 'My current location'),
      });
      setGovernorate(loc.governorate);
    });
  }, [t]);

  const hospitals = useMemo(() => {
    const list = VERIFIED_JORDAN_FACILITIES.filter((f) => f.hasEmergencyRoom);
    if (!pickup) return list.slice(0, 6);
    return [...list]
      .map((f) => ({
        facility: f,
        km: calculateDistanceKm(pickup.latitude, pickup.longitude, f.latitude, f.longitude),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 6)
      .map((x) => x.facility);
  }, [pickup]);

  const dropoff: RideGeoPoint | null = useMemo(() => {
    const f = hospitals.find((h) => h.id === dropoffId);
    return f
      ? { latitude: f.latitude, longitude: f.longitude, label: t(f.nameAr, f.nameEn) }
      : null;
  }, [dropoffId, hospitals, t]);

  const isTransport = serviceType === 'PATIENT_TRANSPORT';
  const canEstimate = !!pickup && (!isTransport || !!dropoff);

  const refreshEstimate = useCallback(async () => {
    if (!pickup || !canEstimate) {
      setEstimate(null);
      return;
    }
    setEstimating(true);
    const res = await rideService.estimate({ service_type: serviceType, pickup, dropoff });
    setEstimating(false);
    if (res.ok) {
      setEstimate(res.data);
      setError(null);
    } else {
      setEstimate(null);
      setError(t(res.messageAr, res.messageEn));
    }
  }, [pickup, dropoff, serviceType, canEstimate, t]);

  useEffect(() => {
    refreshEstimate();
  }, [refreshEstimate]);

  useEffect(() => {
    if (!isTransport) setSchedule('NOW');
  }, [isTransport]);

  const submit = async () => {
    if (!pickup || submitting) return;
    if (isTransport && !dropoff) {
      Alert.alert(t('اختر الوجهة', 'Choose a destination'));
      return;
    }
    setSubmitting(true);
    const res = await rideService.requestRide({
      service_type: serviceType,
      pickup,
      dropoff,
      governorate,
      notes: notes.trim() || null,
      scheduled_for: isTransport ? scheduledIso(schedule) : null,
      category: 'OTHER',
    });
    setSubmitting(false);
    if (res.ok) {
      router.replace(`/ride/${res.data.incident_id}`);
    } else {
      setError(t(res.messageAr, res.messageEn));
      if (serviceType === 'EMERGENCY_AMBULANCE') {
        Alert.alert(t('تعذر إرسال الطلب', 'Request failed'), t(res.messageAr, res.messageEn), [
          { text: t('اتصل بـ 911', 'Call 911'), onPress: callEmergencyCivilDefense },
          { text: t('إغلاق', 'Close'), style: 'cancel' },
        ]);
      }
    }
  };

  const align = { textAlign: isRTL ? ('right' as const) : ('left' as const) };
  const row = { flexDirection: isRTL ? ('row-reverse' as const) : ('row' as const) };

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader
        titleAr="اطلب إسعاف أو نقل مريض"
        titleEn="Request an ambulance"
        onBack={() => router.back()}
      />

      {rideService.isDemoMode && (
        <View style={styles.demoBanner}>
          <Text style={styles.demoText}>
            {t('وضع تجريبي: لن تصل أي سيارة حقيقية', 'Demo mode: no real vehicle will come')}
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        <Pressable style={[styles.sosBar, row]} onPress={callEmergencyCivilDefense}>
          <Text style={styles.sosText}>
            {t('حالة تهدد الحياة؟ اتصل بـ 911 فوراً', 'Life-threatening? Call 911 now')}
          </Text>
          <Text style={styles.sosText}>📞 911</Text>
        </Pressable>

        {pickup ? (
          <TripMap pickup={pickup} dropoff={dropoff} routeTarget="dropoff" height={200} />
        ) : (
          <View style={[styles.mapPlaceholder]}>
            <ActivityIndicator />
            <Text style={styles.muted}>{t('جاري تحديد موقعك...', 'Locating you...')}</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={[styles.label, align]}>📍 {t('موقع الاستلام', 'Pickup')}</Text>
          <Text style={[styles.value, align]}>
            {pickup?.label ?? t('جاري التحديد...', 'Locating...')}
          </Text>
        </View>

        <Text style={[styles.section, align]}>{t('اختر الخدمة', 'Choose a service')}</Text>
        {SERVICE_OPTIONS.map((opt) => {
          const selected = opt.type === serviceType;
          return (
            <Pressable
              key={opt.type}
              onPress={() => setServiceType(opt.type)}
              style={[styles.serviceCard, row, selected && styles.serviceSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <Text style={styles.serviceIcon}>{opt.icon}</Text>
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text style={[styles.serviceTitle, align]}>{t(opt.titleAr, opt.titleEn)}</Text>
                <Text style={[styles.muted, align]}>{t(opt.subtitleAr, opt.subtitleEn)}</Text>
              </View>
              {selected && estimate && !estimating ? (
                <Text style={styles.price}>{formatJod(estimate.estimated_fare_jod)}</Text>
              ) : selected && estimating ? (
                <ActivityIndicator />
              ) : null}
            </Pressable>
          );
        })}

        <Text style={[styles.section, align]}>
          🏥 {t('الوجهة', 'Destination')}
          {!isTransport ? t(' (اختياري - يحددها المسعف)', ' (optional - crew decides)') : ''}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {hospitals.map((h) => {
            const selected = h.id === dropoffId;
            return (
              <Pressable
                key={h.id}
                onPress={() => setDropoffId(selected ? null : h.id)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {t(h.nameAr, h.nameEn)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {isTransport && (
          <>
            <Text style={[styles.section, align]}>🕒 {t('موعد الخدمة', 'When')}</Text>
            <View style={[styles.wrapRow, row]}>
              {SCHEDULE_OPTIONS.map((o) => {
                const selected = o.id === schedule;
                return (
                  <Pressable
                    key={o.id}
                    onPress={() => setSchedule(o.id)}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {t(o.ar, o.en)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <Text style={[styles.section, align]}>{t('ملاحظات للفريق', 'Notes for the crew')}</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder={t(
            'مثال: المريض يستخدم كرسي متحرك، الطابق الثالث بدون مصعد',
            'e.g. wheelchair user, 3rd floor, no elevator',
          )}
          multiline
          maxLength={500}
          style={[styles.input, align]}
        />

        {estimate && (
          <View style={styles.card}>
            <View style={[row, styles.between]}>
              <Text style={styles.label}>💵 {t('الدفع نقداً', 'Cash payment')}</Text>
              <Text style={styles.price}>{formatJod(estimate.estimated_fare_jod)}</Text>
            </View>
            <Text style={[styles.muted, align]}>
              {estimate.available_units > 0
                ? t(
                    `${estimate.available_units} وحدة متاحة • أقرب وحدة خلال ${estimate.nearest_unit_eta_minutes ?? '?'} دقيقة`,
                    `${estimate.available_units} units available • nearest in ${estimate.nearest_unit_eta_minutes ?? '?'} min`,
                  )
                : t(
                    'لا توجد وحدات متاحة قربك حالياً. للحالات الطارئة اتصل بـ 911.',
                    'No units available nearby right now. For emergencies call 911.',
                  )}
            </Text>
            <Text style={[styles.muted, align]}>
              {t(estimate.disclaimer_ar, estimate.disclaimer_en)}
            </Text>
          </View>
        )}

        {error && <Text style={[styles.error, align]}>{error}</Text>}

        <PrimaryButton
          titleAr={estimate ? `اطلب الآن • ${formatJod(estimate.estimated_fare_jod)}` : 'اطلب الآن'}
          titleEn={
            estimate ? `Request now • ${formatJod(estimate.estimated_fare_jod)}` : 'Request now'
          }
          onPress={submit}
          isLoading={submitting}
          disabled={!pickup || (isTransport && !dropoff) || submitting}
          variant="teal"
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 48, gap: 12 },
  demoBanner: { backgroundColor: '#FEF3C7', padding: 8 },
  demoText: { color: '#92400E', textAlign: 'center', fontWeight: '700' },
  sosBar: {
    backgroundColor: '#D32F2F',
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sosText: { color: '#FFFFFF', fontWeight: '800' },
  mapPlaceholder: {
    height: 200,
    borderRadius: 16,
    backgroundColor: '#E8EEF3',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  section: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  label: { fontSize: 13, fontWeight: '700', color: '#334155' },
  value: { fontSize: 15, color: '#0F172A' },
  muted: { fontSize: 12, color: '#64748B' },
  serviceCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  serviceSelected: { borderColor: '#0D9488', backgroundColor: '#F0FDFA' },
  serviceIcon: { fontSize: 32 },
  serviceTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  price: { fontSize: 16, fontWeight: '800', color: '#0F766E' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginEnd: 8,
    marginBottom: 8,
  },
  chipSelected: { backgroundColor: '#0D9488', borderColor: '#0D9488' },
  chipText: { color: '#334155', fontWeight: '600' },
  chipTextSelected: { color: '#FFFFFF' },
  wrapRow: { flexWrap: 'wrap' },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    minHeight: 70,
  },
  between: { justifyContent: 'space-between', alignItems: 'center' },
  error: { color: '#B91C1C', fontWeight: '700' },
});
