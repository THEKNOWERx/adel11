import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function ResponderHomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>MED-RESCUE RESPONDER</Text>
      <Text style={styles.subtitle}>بوابة المستجيب الطبي المعتمد - الأردن</Text>
      <Text style={styles.status}>نظام محمي ومعتمد للفرق الإسعافية المرخصة فقط</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#0F172A',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#D32F2F',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#E2E8F0',
    marginBottom: 16,
    textAlign: 'center',
  },
  status: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
  },
});
