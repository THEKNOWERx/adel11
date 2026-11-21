import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTheme, EmergencyButton } from '@med-rescue/ui-components';
import { callEmergencyCivilDefense } from '../src/services/phoneDialer';

export default function SplashScreen() {
  const { tokens, t } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/onboarding');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <View style={styles.centerContent}>
        {/* Emblem Graphic */}
        <View style={styles.emblemContainer}>
          <View style={styles.outerRing}>
            <Text style={styles.emblemSymbol}>✚</Text>
          </View>
        </View>

        <Text style={styles.brandTitle}>MED-RESCUE</Text>
        <Text style={styles.brandSubtitle}>
          {t('المنصة الوطنية للإسعاف والطوارئ - الأردن', 'Jordan National Emergency & Medical Platform')}
        </Text>

        <Text style={styles.tagline}>
          {t('رعاية طبية موثوقة في الوقت والمكان المناسب', 'Trusted Medical Care When & Where It Matters')}
        </Text>
      </View>

      {/* Emergency Call Shortcut: Always accessible without waiting or registering */}
      <View style={styles.emergencyFooter}>
        <TouchableOpacity
          style={styles.direct911Button}
          onPress={callEmergencyCivilDefense}
          accessibilityRole="button"
          accessibilityLabel={t('اتصال فوري بالدفاع المدني 911', 'Instant 911 Civil Defense Call')}
        >
          <Text style={styles.direct911Text}>
            🚨 {t('اتصال طوارئ فوري 911 (الدفاع المدني)', 'Direct Emergency Call: 911 (Civil Defense)')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A2540',
    justifyContent: 'space-between',
    padding: 24,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emblemContainer: {
    marginBottom: 24,
  },
  outerRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(13, 148, 136, 0.15)',
    borderWidth: 2,
    borderColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emblemSymbol: {
    fontSize: 48,
    color: '#0D9488',
    fontWeight: 'bold',
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  brandSubtitle: {
    fontSize: 16,
    color: '#CBD5E1',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  tagline: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 280,
  },
  emergencyFooter: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  direct911Button: {
    backgroundColor: '#D32F2F',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  direct911Text: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
