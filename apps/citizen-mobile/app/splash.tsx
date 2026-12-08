import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@med-rescue/ui-components';
import { callEmergencyCivilDefense } from '../src/services/phoneDialer';

export default function SplashScreen() {
  const { t } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/onboarding');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080D1A" />

      <View style={styles.centerContent}>
        {/* Emblem Graphic */}
        <View style={styles.emblemContainer}>
          <View style={styles.outerRing}>
            <Text style={styles.emblemSymbol}>🚨</Text>
          </View>
        </View>

        <Text style={styles.brandTitle}>FIRST RESPONSE 911</Text>
        <Text style={styles.brandSubtitle}>
          {t('المنصة الوطنية الأردنية للطوارئ والإسعاف', 'Jordan National Emergency Platform')}
        </Text>

        <Text style={styles.tagline}>
          {t(
            'استجابة فورية ذكية لإنقاذ الأرواح في كافة محافظات المملكة',
            'Smart rapid emergency response across all Jordanian governorates',
          )}
        </Text>
      </View>

      {/* Emergency Call Shortcut */}
      <View style={styles.emergencyFooter}>
        <TouchableOpacity
          style={styles.direct911Button}
          onPress={callEmergencyCivilDefense}
          accessibilityRole="button"
          accessibilityLabel={t('اتصال فوري بالدفاع المدني 911', 'Instant 911 Civil Defense Call')}
        >
          <Text style={styles.direct911Text}>
            🚨{' '}
            {t(
              'اتصال طوارئ فوري 911 (الدفاع المدني)',
              'Direct Emergency Call: 911 (Civil Defense)',
            )}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080D1A',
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
    backgroundColor: 'rgba(255, 42, 85, 0.15)',
    borderWidth: 2,
    borderColor: '#FF2A55',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emblemSymbol: {
    fontSize: 48,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  brandSubtitle: {
    fontSize: 15,
    color: '#00E5FF',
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
    backgroundColor: '#FF2A55',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#FF2A55',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  direct911Text: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
