import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>MED-RESCUE</Text>
      <Text style={styles.subtitle}>منصة الإسعاف والرعاية الطبية - الأردن</Text>
      <Text style={styles.disclaimer}>
        في حالات الطوارئ الحرجة اتصل فوراً بـ 911 (مديرية الأمن العام / الدفاع المدني)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#006699',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#334155',
    marginBottom: 24,
    textAlign: 'center',
  },
  disclaimer: {
    fontSize: 14,
    color: '#D32F2F',
    textAlign: 'center',
    fontWeight: '600',
    paddingHorizontal: 16,
  },
});
