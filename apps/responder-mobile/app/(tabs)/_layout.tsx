import React from 'react';
import { Tabs } from 'expo-router';
import { useTheme } from '@med-rescue/ui-components';

export default function ResponderTabsLayout() {
  const { tokens, isRTL, t } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0A192F',
          borderTopColor: '#1E293B',
          height: 64,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#38BDF8',
        tabBarInactiveTintColor: '#64748B',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('لوحة التحكم', 'Dashboard'),
        }}
      />
      <Tabs.Screen
        name="incidents"
        options={{
          title: t('البلاغات المسندة', 'Assigned'),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('سجل المهام', 'History'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('الملف المهني', 'Profile'),
        }}
      />
    </Tabs>
  );
}
