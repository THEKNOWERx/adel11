import React, { useEffect } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useResponderAuth } from '../src/auth/ResponderAuthContext';
import { LoadingIndicator, useTheme } from '@med-rescue/ui-components';

export default function RootIndexScreen() {
  const router = useRouter();
  const { isAuthenticated, isVerified, isLoading } = useResponderAuth();
  const { t } = useTheme();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated && isVerified) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/login');
      }
    }
  }, [isLoading, isAuthenticated, isVerified]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A192F" />
      <View style={styles.loadingContainer}>
        <LoadingIndicator
          size="large"
          color="#38BDF8"
          messageAr="جاري التحقق من الاعتماد المهني وبدء جلسة الاستجابة..."
          messageEn="Authenticating clinical credentials & loading field portal..."
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A192F',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
});
