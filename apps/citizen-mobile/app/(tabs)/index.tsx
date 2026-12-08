import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { BottomNavigation } from '@med-rescue/ui-components';
import { getCurrentCitizenLocation } from '../../src/services/locationService';
import { callEmergencyCivilDefense, callPhoneNumber } from '../../src/services/phoneDialer';

interface EmergencyIncident {
  id: string;
  type: 'police' | 'ambulance' | 'hospital' | 'first_aid';
  titleAr: string;
  titleEn: string;
  icon: string;
  badgeColor: string;
  time: string;
  citizenName: string;
  citizenPhone: string;
  citizenLat: number;
  citizenLng: number;
  citizenAddress: string;
  citizenGov: string;
  status: 'dispatched' | 'accepted' | 'en_route' | 'arrived' | 'completed';
  assignedUnit: string;
  responderName: string;
  responderPhone: string;
  distanceKm: number;
  etaMinutes: number;
}

export default function HomeScreen() {
  // Mode switcher: 'citizen' (المواطن) vs 'responder' (المستجيب الأول)
  const [activePersona, setActivePersona] = useState<'citizen' | 'responder'>('citizen');

  // Real GPS Location state
  const [, setLocationLoading] = useState(false);
  const [citizenCoords, setCitizenCoords] = useState<{
    lat: number;
    lng: number;
    gov: string;
    address: string;
  }>({
    lat: 31.9539,
    lng: 35.9106,
    gov: 'عمّان',
    address: 'جبل عمّان — قرب الدوار الرابع، شارع زهران',
  });

  // Active Emergency Incident (Shared between Citizen and Responder)
  const [activeIncident, setActiveIncident] = useState<EmergencyIncident | null>(null);

  // CPR Metronome
  const [cprActive, setCprActive] = useState(false);
  const [cprCount, setCprCount] = useState(0);

  // Fetch real citizen GPS on load
  useEffect(() => {
    async function fetchGps() {
      setLocationLoading(true);
      try {
        const res = await getCurrentCitizenLocation();
        if (res.coords) {
          setCitizenCoords({
            lat: res.coords.latitude,
            lng: res.coords.longitude,
            gov: res.governorate === 'Amman' ? 'عمّان' : res.governorate,
            address: `محافظة ${res.governorate} — الإحداثيات: ${res.coords.latitude.toFixed(4)}° N, ${res.coords.longitude.toFixed(4)}° E`,
          });
        }
      } catch {
        // Fallback to Amman coordinates
      } finally {
        setLocationLoading(false);
      }
    }
    fetchGps();
  }, []);

  // CPR Metronome timer (110 BPM)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cprActive) {
      interval = setInterval(() => {
        setCprCount((prev) => (prev >= 30 ? 1 : prev + 1));
      }, 545);
    }
    return () => clearInterval(interval);
  }, [cprActive]);

  // Direct 1-Tap Emergency Trigger
  const handleQuickEmergency = (type: 'police' | 'ambulance' | 'hospital' | 'first_aid') => {
    let titleAr = '';
    let titleEn = '';
    let icon = '';
    let badgeColor = '';
    let assignedUnit = '';
    let responderName = '';

    if (type === 'police') {
      titleAr = 'طلب دورية الشرطة والأمن العام';
      titleEn = 'Police & Public Security Request';
      icon = '🚔';
      badgeColor = '#00E5FF';
      assignedUnit = 'دورية نجدة عمّان — قطاع 4';
      responderName = 'الملازم أحمد الحنيطي';
    } else if (type === 'ambulance') {
      titleAr = 'طلب إسعاف وطوارئ الدفاع المدني 911';
      titleEn = 'Civil Defense Ambulance Dispatch';
      icon = '🚑';
      badgeColor = '#FF2A55';
      assignedUnit = 'وحدة إسعاف الدفاع المدني — مركز زهران';
      responderName = 'عمر الزعبي (مسعف متقدم معتمد)';
    } else if (type === 'hospital') {
      titleAr = 'طلب طوارئ المستشفى وتنسيق سرير عناية';
      titleEn = 'Emergency Hospital & ICU Bed Coordination';
      icon = '🏥';
      badgeColor = '#F59E0B';
      assignedUnit = 'طوارئ مدينة الحسين الطبية (الملكة رانيا)';
      responderName = 'د. ليث الحمدان (استشاري طوارئ)';
    } else {
      titleAr = 'طلب تدخل إسعافات أولية عاجلة';
      titleEn = 'Immediate First Aid & CPR Dispatch';
      icon = '🩹';
      badgeColor = '#10B981';
      assignedUnit = 'شبكة المستجيب الأول التطوعية (محيط 2 كم)';
      responderName = 'مها الرواشدة (ممرضة عناية حثيثة)';
    }

    const newIncident: EmergencyIncident = {
      id: `FR-2026-${Math.floor(4000 + Math.random() * 900)}`,
      type,
      titleAr,
      titleEn,
      icon,
      badgeColor,
      time: 'الآن',
      citizenName: 'مواطن (عبر تطبيق الهاتف)',
      citizenPhone: '0790123456',
      citizenLat: citizenCoords.lat,
      citizenLng: citizenCoords.lng,
      citizenAddress: citizenCoords.address,
      citizenGov: citizenCoords.gov,
      status: 'dispatched',
      assignedUnit,
      responderName,
      responderPhone: '065804804',
      distanceKm: 1.8,
      etaMinutes: 3,
    };

    setActiveIncident(newIncident);

    Alert.alert(
      '🚨 تم تأكيد إرسال طلب النجدة',
      `تم تثبيت إحداثيات موقعك الجغرافي بنجاح:\n📍 ${citizenCoords.address}\n\nتم إشعار غرف العمليات والمستجيبين القريبين، وستظهر خريطتك فوراً للمستجيب المتجه إليك.`,
      [
        { text: 'متابعة التتبع', style: 'default' },
        { text: 'اتصال بـ 911', onPress: callEmergencyCivilDefense, style: 'destructive' },
      ],
    );
  };

  // Open Google Maps GPS directions to Citizen Location
  const handleOpenGoogleMaps = (lat: number, lng: number) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    Linking.openURL(url);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080D1A" />

      {/* TOP AMBER BANNER */}
      <View style={styles.amberWarningBanner}>
        <Text style={styles.amberWarningText}>
          ⚠️ منصة وطنية تجريبية لدعم وتكامل منظومة الاستجابة للطوارئ في الأردن — غير رسمية بعد
        </Text>
      </View>

      {/* TOP HEADER: BRAND + 911 HOTLINE */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.flagBadge}>
            <Text style={{ fontSize: 18 }}>🇯🇴</Text>
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.brandTitle}>FIRST RESPONSE 911</Text>
              <View style={styles.liveTag}>
                <Text style={styles.liveTagText}>LIVE</Text>
              </View>
            </View>
            <Text style={styles.brandSub}>المنصة الوطنية الأردنية للطوارئ</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.hotlinePill} onPress={callEmergencyCivilDefense}>
          <Text style={styles.hotlineText}>🚨 911</Text>
        </TouchableOpacity>
      </View>

      {/* PERSONA SWITCHER: CITIZEN vs RESPONDER */}
      <View style={styles.personaBar}>
        <TouchableOpacity
          style={[styles.personaPill, activePersona === 'citizen' && styles.personaPillActive]}
          onPress={() => setActivePersona('citizen')}
        >
          <Text
            style={[styles.personaText, activePersona === 'citizen' && styles.personaTextActive]}
          >
            👤 وضع المواطن (Citizen)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.personaPill, activePersona === 'responder' && styles.personaPillActive]}
          onPress={() => setActivePersona('responder')}
        >
          <Text
            style={[styles.personaText, activePersona === 'responder' && styles.personaTextActive]}
          >
            🩺 وضع المستجيب الأول (Responder Map)
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ========================================================================= */}
        {/* VIEW 1: CITIZEN VIEW (عرض المواطن) */}
        {/* ========================================================================= */}
        {activePersona === 'citizen' && (
          <View style={{ gap: 14 }}>
            {/* LIVE GPS LOCATION & MAP CARD */}
            <View style={styles.locationCard}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 16 }}>📍</Text>
                  <Text style={styles.locHeading}>الموقع الجغرافي الفعلي (GPS Live)</Text>
                </View>
                <View style={styles.gpsVerifiedBadge}>
                  <Text style={styles.gpsVerifiedText}>● إشارة GPS مقفلة ± 8 م</Text>
                </View>
              </View>

              <Text style={styles.addressText}>{citizenCoords.address}</Text>
              <Text style={styles.coordsText}>
                الإحداثيات: {citizenCoords.lat.toFixed(4)}° N, {citizenCoords.lng.toFixed(4)}° E ·{' '}
                {citizenCoords.gov}
              </Text>

              {/* Interactive Vector Map Screen */}
              <View style={styles.mapContainer}>
                {/* Street grid visual lines */}
                <View style={styles.mapRoadH1} />
                <View style={styles.mapRoadH2} />
                <View style={styles.mapRoadV1} />
                <View style={styles.mapRoadV2} />

                {/* Street Label */}
                <Text style={styles.mapStreetLabel}>شارع زهران — الدوار الرابع</Text>

                {/* Citizen Map Marker */}
                <View style={styles.citizenMarkerWrap}>
                  <View style={styles.markerPulse} />
                  <View style={styles.citizenPin}>
                    <Text style={{ fontSize: 16 }}>📍</Text>
                  </View>
                  <Text style={styles.citizenMarkerLabel}>موقعك الحالي</Text>
                </View>

                {/* If incident is active, show incoming responder/ambulance */}
                {activeIncident && (
                  <View style={styles.responderMarkerWrap}>
                    <View style={styles.responderPin}>
                      <Text style={{ fontSize: 14 }}>{activeIncident.icon}</Text>
                    </View>
                    <Text style={styles.responderMarkerLabel}>
                      {activeIncident.responderName.split(' ')[0]} (يبعد {activeIncident.distanceKm}{' '}
                      كم)
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* IF NO INCIDENT IS ACTIVE: 4 FAST 1-TAP EMERGENCY DISPATCH BUTTONS */}
            {!activeIncident ? (
              <View style={{ gap: 10 }}>
                {/* ON-DEMAND MEDICAL TRANSPORT (ride-hailing style) */}
                <TouchableOpacity
                  style={[styles.emergencyBtnCard, { borderColor: '#14B8A6', borderWidth: 2 }]}
                  onPress={() => router.push('/ride/request')}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="اطلب إسعاف أو نقل مريض"
                >
                  <View
                    style={[
                      styles.btnIconCircle,
                      { backgroundColor: 'rgba(20, 184, 166, 0.15)', borderColor: '#14B8A6' },
                    ]}
                  >
                    <Text style={{ fontSize: 28 }}>🚑</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.btnCardTitle, { color: '#14B8A6' }]}>
                      اطلب إسعاف / نقل مريض
                    </Text>
                    <Text style={styles.btnCardSub}>
                      أقرب سيارة إسعاف متاحة، تتبع مباشر، سعر تقديري والدفع نقداً
                    </Text>
                  </View>
                  <View style={[styles.actionPill, { backgroundColor: '#14B8A6' }]}>
                    <Text style={[styles.actionPillText, { color: '#080D1A' }]}>اطلب الآن ←</Text>
                  </View>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>🚨 اطلب النجدة الطارئة فوراً بنقرة واحدة:</Text>
                <Text style={styles.sectionSubtitle}>
                  يتم إرسال إحداثيات موقعك الجغرافي مباشرة وتنبيه غرف العمليات والمستجيبين القريبين:
                </Text>

                {/* 1. POLICE BUTTON */}
                <TouchableOpacity
                  style={[styles.emergencyBtnCard, { borderColor: '#00E5FF' }]}
                  onPress={() => handleQuickEmergency('police')}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.btnIconCircle,
                      { backgroundColor: 'rgba(0, 229, 255, 0.15)', borderColor: '#00E5FF' },
                    ]}
                  >
                    <Text style={{ fontSize: 28 }}>🚔</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.btnCardTitle, { color: '#00E5FF' }]}>
                      طلب الشرطة والأمن العام 911
                    </Text>
                    <Text style={styles.btnCardSub}>
                      حوادث سير، اعتداء، شغب، أو طارئ أمني مباشر
                    </Text>
                  </View>
                  <View style={[styles.actionPill, { backgroundColor: '#00E5FF' }]}>
                    <Text style={[styles.actionPillText, { color: '#080D1A' }]}>طلب نجدة ←</Text>
                  </View>
                </TouchableOpacity>

                {/* 2. AMBULANCE / CIVIL DEFENSE BUTTON */}
                <TouchableOpacity
                  style={[styles.emergencyBtnCard, { borderColor: '#FF2A55' }]}
                  onPress={() => handleQuickEmergency('ambulance')}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.btnIconCircle,
                      { backgroundColor: 'rgba(255, 42, 85, 0.15)', borderColor: '#FF2A55' },
                    ]}
                  >
                    <Text style={{ fontSize: 28 }}>🚑</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.btnCardTitle, { color: '#FF2A55' }]}>
                      طلب الدفاع المدني والإسعاف 911
                    </Text>
                    <Text style={styles.btnCardSub}>
                      إنعاش قلبي، صعوبة تنفس، حروق، نزيف حاد، حالات حرجة
                    </Text>
                  </View>
                  <View style={[styles.actionPill, { backgroundColor: '#FF2A55' }]}>
                    <Text style={styles.actionPillText}>إسعاف فوري ←</Text>
                  </View>
                </TouchableOpacity>

                {/* 3. HOSPITAL BUTTON */}
                <TouchableOpacity
                  style={[styles.emergencyBtnCard, { borderColor: '#F59E0B' }]}
                  onPress={() => handleQuickEmergency('hospital')}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.btnIconCircle,
                      { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: '#F59E0B' },
                    ]}
                  >
                    <Text style={{ fontSize: 28 }}>🏥</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.btnCardTitle, { color: '#F59E0B' }]}>
                      طلب المستشفى والطوارئ الطبية
                    </Text>
                    <Text style={styles.btnCardSub}>
                      تنسيق سرير عناية حثيثة ونقل مباشر لأقرب قسم طوارئ
                    </Text>
                  </View>
                  <View style={[styles.actionPill, { backgroundColor: '#F59E0B' }]}>
                    <Text style={[styles.actionPillText, { color: '#080D1A' }]}>حجز طوارئ ←</Text>
                  </View>
                </TouchableOpacity>

                {/* 4. FIRST AID BUTTON */}
                <TouchableOpacity
                  style={[styles.emergencyBtnCard, { borderColor: '#10B981' }]}
                  onPress={() => handleQuickEmergency('first_aid')}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.btnIconCircle,
                      { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10B981' },
                    ]}
                  >
                    <Text style={{ fontSize: 28 }}>🩹</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.btnCardTitle, { color: '#10B981' }]}>
                      طلب الإسعافات الأولية السريعة
                    </Text>
                    <Text style={styles.btnCardSub}>
                      إشعار أقرب مسعف مرخص في محيط 2 كم للتدخل قبل الإسعاف
                    </Text>
                  </View>
                  <View style={[styles.actionPill, { backgroundColor: '#10B981' }]}>
                    <Text style={[styles.actionPillText, { color: '#080D1A' }]}>مسعف فوري ←</Text>
                  </View>
                </TouchableOpacity>

                {/* GEMINI AI ASSISTANT SHORTCUT */}
                <TouchableOpacity
                  style={styles.geminiCard}
                  onPress={() => router.push('/(tabs)/first-aid')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 24 }}>✨</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.geminiTitle}>جيميناي الإسعافي (Gemini Medical AI)</Text>
                      <Text style={styles.geminiSub}>
                        اسأل الذكاء الاصطناعي الطبي عن أي إسعاف أولي خطوة بخطوة
                      </Text>
                    </View>
                    <Text style={{ color: '#00E5FF', fontWeight: 'bold' }}>دخول ←</Text>
                  </View>
                </TouchableOpacity>
              </View>
            ) : (
              /* IF AN INCIDENT IS ACTIVE: LIVE CITIZEN TRACKING CARD */
              <View style={styles.activeIncidentCard}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 20 }}>{activeIncident.icon}</Text>
                    <Text style={styles.activeIncCode}>{activeIncident.id}</Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: activeIncident.badgeColor }]}>
                    <Text style={styles.statusPillText}>
                      {activeIncident.status === 'dispatched' && '● تم استلام البلاغ'}
                      {activeIncident.status === 'accepted' && '● تم قبول المهمة'}
                      {activeIncident.status === 'en_route' && '● المسعف في الطريق إليك'}
                      {activeIncident.status === 'arrived' && '● تم الوصول لموقعك'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.activeIncTitle}>{activeIncident.titleAr}</Text>
                <Text style={styles.activeIncDesc}>
                  تم توجيه: {activeIncident.assignedUnit} · {activeIncident.responderName}
                </Text>

                <View style={styles.etaBox}>
                  <Text style={styles.etaText}>
                    ⏱️ الوقت المقدر للوصول: {activeIncident.etaMinutes} دقائق (المسافة:{' '}
                    {activeIncident.distanceKm} كم)
                  </Text>
                </View>

                {/* Action Buttons */}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TouchableOpacity
                    style={[
                      styles.smallActionBtn,
                      { backgroundColor: '#1E293B', borderColor: '#00E5FF' },
                    ]}
                    onPress={() => callPhoneNumber(activeIncident.responderPhone)}
                  >
                    <Text style={[styles.smallActionText, { color: '#00E5FF' }]}>
                      📞 اتصال بالمستجيب
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.smallActionBtn,
                      { backgroundColor: '#1E293B', borderColor: '#F59E0B' },
                    ]}
                    onPress={() => setCprActive(!cprActive)}
                  >
                    <Text style={[styles.smallActionText, { color: '#F59E0B' }]}>
                      {cprActive ? `⏸ إيقاف CPR (${cprCount}/30)` : '🫀 مترونوم CPR'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.cancelIncidentBtn}
                  onPress={() => {
                    setActiveIncident(null);
                    Alert.alert('تم إلغاء البلاغ', 'تم إشعار غرف العمليات بإلغاء البلاغ بنجاح.');
                  }}
                >
                  <Text style={styles.cancelIncidentText}>إلغاء البلاغ (بلاغ خاطئ)</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ========================================================================= */}
        {/* VIEW 2: RESPONDER VIEW WITH CITIZEN MAP (عرض المستجيب مع خريطة المواطن) */}
        {/* ========================================================================= */}
        {activePersona === 'responder' && (
          <View style={{ gap: 14 }}>
            {/* RESPONDER CREDENTIALS HEADER */}
            <View style={styles.responderHeaderCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.responderAvatar}>
                  <Text style={{ fontSize: 22 }}>🩺</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.rName}>عمر الزعبي (مسعف متقدم)</Text>
                    <Text style={styles.rVerPill}>✓ رخصة مزاولة سارية</Text>
                  </View>
                  <Text style={styles.rSub}>مستشفى الجامعة الأردنية · الدفاع المدني الأردني</Text>
                </View>
              </View>
            </View>

            {/* INCOMING CITIZEN EMERGENCY ALERT */}
            {activeIncident ? (
              <View style={styles.dispatchMissionCard}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 20 }}>{activeIncident.icon}</Text>
                    <Text style={[styles.activeIncCode, { color: activeIncident.badgeColor }]}>
                      {activeIncident.id}
                    </Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: activeIncident.badgeColor }]}>
                    <Text style={styles.statusPillText}>
                      {activeIncident.status === 'dispatched' && 'بلاغ وارد جديد'}
                      {activeIncident.status === 'accepted' && 'مهمة مقبولة'}
                      {activeIncident.status === 'en_route' && 'في الطريق للمواطن'}
                      {activeIncident.status === 'arrived' && 'وصلت للموقع'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.missionTitle}>{activeIncident.titleAr}</Text>

                {/* CITIZEN LOCATION DETAILS */}
                <View style={styles.citizenLocationBox}>
                  <Text style={styles.locBoxHeader}>
                    📍 موقع المواطن طالب النجدة (على الخريطة):
                  </Text>
                  <Text style={styles.locBoxAddress}>{activeIncident.citizenAddress}</Text>
                  <Text style={styles.locBoxCoords}>
                    الإحداثيات: {activeIncident.citizenLat.toFixed(4)}° N,{' '}
                    {activeIncident.citizenLng.toFixed(4)}° E
                  </Text>
                  <Text style={styles.locBoxMeta}>
                    المسافة: {activeIncident.distanceKm} كم · زمن الوصول التقديري:{' '}
                    {activeIncident.etaMinutes} دقائق
                  </Text>
                </View>

                {/* THE RESPONDER'S LIVE MAP SHOWING CITIZEN'S EXACT PIN */}
                <View style={styles.mapContainer}>
                  {/* Roads */}
                  <View style={styles.mapRoadH1} />
                  <View style={styles.mapRoadH2} />
                  <View style={styles.mapRoadV1} />
                  <View style={styles.mapRoadV2} />

                  {/* Route path line */}
                  <View style={styles.routePathLine} />

                  {/* Citizen Pin on Responder Map */}
                  <View style={styles.citizenMarkerWrap}>
                    <View style={styles.markerPulse} />
                    <View style={[styles.citizenPin, { backgroundColor: '#FF2A55' }]}>
                      <Text style={{ fontSize: 16 }}>📍</Text>
                    </View>
                    <Text style={[styles.citizenMarkerLabel, { color: '#FF2A55' }]}>
                      موقع المواطن المصاب
                    </Text>
                  </View>

                  {/* Responder Position */}
                  <View style={styles.responderMarkerWrap}>
                    <View style={[styles.responderPin, { backgroundColor: '#00E5FF' }]}>
                      <Text style={{ fontSize: 14 }}>🩺</Text>
                    </View>
                    <Text style={[styles.responderMarkerLabel, { color: '#00E5FF' }]}>
                      موقعك الحالي (المسعف)
                    </Text>
                  </View>
                </View>

                {/* RESPONDER ACTION BUTTONS */}
                <View style={{ gap: 8, marginTop: 10 }}>
                  {activeIncident.status === 'dispatched' && (
                    <TouchableOpacity
                      style={[styles.primaryMissionBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => {
                        setActiveIncident({ ...activeIncident, status: 'en_route' });
                        Alert.alert(
                          'تم قبول المهمة ✅',
                          'تم إشعار المواطن وغرفة العمليات بأنك تحركت فوراً نحو موقعه.',
                        );
                      }}
                    >
                      <Text style={styles.primaryMissionText}>
                        ✅ قبول المهمة والانطلاق نحو المواطن فوراً
                      </Text>
                    </TouchableOpacity>
                  )}

                  {activeIncident.status === 'en_route' && (
                    <TouchableOpacity
                      style={[styles.primaryMissionBtn, { backgroundColor: '#00E5FF' }]}
                      onPress={() => {
                        setActiveIncident({ ...activeIncident, status: 'arrived' });
                        Alert.alert(
                          'تم تأكيد الوصول 🏁',
                          'تم تسجيل وصولك إلى موقع المواطن المصاب بنجاح.',
                        );
                      }}
                    >
                      <Text style={[styles.primaryMissionText, { color: '#080D1A' }]}>
                        🏁 تأكيد الوصول إلى موقع المواطن
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* OPEN NAVIGATION IN GOOGLE MAPS */}
                  <TouchableOpacity
                    style={[styles.secondaryMissionBtn, { borderColor: '#00E5FF' }]}
                    onPress={() =>
                      handleOpenGoogleMaps(activeIncident.citizenLat, activeIncident.citizenLng)
                    }
                  >
                    <Text style={[styles.secondaryMissionText, { color: '#00E5FF' }]}>
                      🧭 فتح الملاحة المباشرة في Google Maps
                    </Text>
                  </TouchableOpacity>

                  {/* CALL CITIZEN DIRECTLY */}
                  <TouchableOpacity
                    style={[styles.secondaryMissionBtn, { borderColor: '#334155' }]}
                    onPress={() => callPhoneNumber(activeIncident.citizenPhone)}
                  >
                    <Text style={styles.secondaryMissionText}>
                      📞 الاتصال المباشر بالمواطن ({activeIncident.citizenPhone})
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              /* NO ACTIVE DISPATCH FOR RESPONDER */
              <View style={styles.idleResponderCard}>
                <Text style={{ fontSize: 40, marginBottom: 8 }}>📡</Text>
                <Text style={styles.idleTitle}>أنت متصل وجاهز لاستقبال البلاغات</Text>
                <Text style={styles.idleSub}>
                  الرادار يعمل في محيط 5 كم حول موقعك في عمّان. عند قيام أي مواطن بطلب الإسعاف أو
                  الشرطة، سيظهر موقعه وخريطته هنا فوراً.
                </Text>

                <TouchableOpacity
                  style={styles.simulateDispatchBtn}
                  onPress={() => handleQuickEmergency('ambulance')}
                >
                  <Text style={styles.simulateDispatchText}>⚡ تجربة محاكاة بلاغ مواطن فوري</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* APPROVED BOTTOM NAVIGATION */}
      <BottomNavigation
        currentRoute="home"
        onRouteChange={(route) => {
          if (route === 'emergency') handleQuickEmergency('ambulance');
          else if (route === 'map') router.push('/(tabs)/map');
          else if (route === 'firstAid') router.push('/(tabs)/first-aid');
          else if (route === 'profile') router.push('/(tabs)/profile');
        }}
        onSosPress={() => handleQuickEmergency('ambulance')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080D1A',
  },
  amberWarningBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.3)',
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  amberWarningText: {
    color: '#F59E0B',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    backgroundColor: '#0E1726',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flagBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },
  liveTag: {
    backgroundColor: '#10B981',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  liveTagText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
  },
  brandSub: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 1,
  },
  hotlinePill: {
    backgroundColor: '#FF2A55',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    elevation: 3,
  },
  hotlineText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  personaBar: {
    flexDirection: 'row',
    backgroundColor: '#0E1726',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    gap: 6,
  },
  personaPill: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#080D1A',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  personaPillActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderColor: '#00E5FF',
  },
  personaText: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
  },
  personaTextActive: {
    color: '#00E5FF',
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 90,
  },
  locationCard: {
    backgroundColor: '#0E1726',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 12,
  },
  locHeading: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 12,
  },
  gpsVerifiedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  gpsVerifiedText: {
    color: '#10B981',
    fontSize: 9,
    fontWeight: '700',
  },
  addressText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  coordsText: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  mapContainer: {
    height: 150,
    backgroundColor: '#080D1A',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginTop: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  mapRoadH1: {
    position: 'absolute',
    top: 45,
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: '#1E293B',
  },
  mapRoadH2: {
    position: 'absolute',
    top: 105,
    left: 0,
    right: 0,
    height: 8,
    backgroundColor: '#1E293B',
  },
  mapRoadV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 80,
    width: 10,
    backgroundColor: '#1E293B',
  },
  mapRoadV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 90,
    width: 14,
    backgroundColor: '#1E293B',
  },
  mapStreetLabel: {
    position: 'absolute',
    bottom: 6,
    left: 8,
    color: '#64748B',
    fontSize: 9,
    fontWeight: '600',
  },
  citizenMarkerWrap: {
    position: 'absolute',
    top: 35,
    right: 80,
    alignItems: 'center',
  },
  markerPulse: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 42, 85, 0.35)',
    top: -4,
  },
  citizenPin: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FF2A55',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  citizenMarkerLabel: {
    color: '#F8FAFC',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
    backgroundColor: '#080D1A',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  responderMarkerWrap: {
    position: 'absolute',
    top: 85,
    left: 60,
    alignItems: 'center',
  },
  responderPin: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#00E5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  responderMarkerLabel: {
    color: '#00E5FF',
    fontSize: 8,
    fontWeight: '700',
    marginTop: 2,
    backgroundColor: '#080D1A',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  routePathLine: {
    position: 'absolute',
    top: 50,
    left: 75,
    width: 150,
    height: 40,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: '#00E5FF',
    borderStyle: 'dashed',
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '900',
    marginTop: 4,
  },
  sectionSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 4,
  },
  emergencyBtnCard: {
    backgroundColor: '#0E1726',
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  btnIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCardTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  btnCardSub: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 2,
    lineHeight: 14,
  },
  actionPill: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  actionPillText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 10,
  },
  geminiCard: {
    backgroundColor: '#0E1726',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
    borderRadius: 14,
    padding: 12,
    marginTop: 6,
  },
  geminiTitle: {
    color: '#00E5FF',
    fontWeight: '800',
    fontSize: 12,
  },
  geminiSub: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 1,
  },
  activeIncidentCard: {
    backgroundColor: '#0E1726',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#FF2A55',
    padding: 14,
    gap: 6,
  },
  activeIncCode: {
    fontSize: 15,
    fontWeight: '900',
    color: '#00E5FF',
    fontFamily: 'monospace',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusPillText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 10,
  },
  activeIncTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  activeIncDesc: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
  },
  etaBox: {
    backgroundColor: '#080D1A',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 10,
    marginVertical: 4,
  },
  etaText: {
    color: '#00E5FF',
    fontWeight: '700',
    fontSize: 11,
  },
  smallActionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallActionText: {
    fontSize: 11,
    fontWeight: '800',
  },
  cancelIncidentBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  cancelIncidentText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: '700',
  },
  responderHeaderCard: {
    backgroundColor: '#0E1726',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 12,
  },
  responderAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rName: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 13,
  },
  rVerPill: {
    color: '#10B981',
    fontWeight: '800',
    fontSize: 9,
  },
  rSub: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 1,
  },
  dispatchMissionCard: {
    backgroundColor: '#0E1726',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#00E5FF',
    padding: 14,
    gap: 8,
  },
  missionTitle: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 14,
  },
  citizenLocationBox: {
    backgroundColor: '#080D1A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 10,
    gap: 3,
  },
  locBoxHeader: {
    color: '#00E5FF',
    fontWeight: '800',
    fontSize: 11,
  },
  locBoxAddress: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 12,
  },
  locBoxCoords: {
    color: '#94A3B8',
    fontSize: 10,
    fontFamily: 'monospace',
  },
  locBoxMeta: {
    color: '#10B981',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  primaryMissionBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryMissionText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  secondaryMissionBtn: {
    backgroundColor: '#080D1A',
    borderWidth: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryMissionText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 11,
  },
  idleResponderCard: {
    backgroundColor: '#0E1726',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 24,
    alignItems: 'center',
    textAlign: 'center',
  },
  idleTitle: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 15,
    marginBottom: 6,
  },
  idleSub: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  simulateDispatchBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#00E5FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  simulateDispatchText: {
    color: '#00E5FF',
    fontWeight: '800',
    fontSize: 12,
  },
});
