import React from 'react';
import { Stack } from 'expo-router';
import { ThemeProvider } from '@med-rescue/ui-components';
import { ResponderAuthProvider } from '../src/auth/ResponderAuthContext';

export default function RootLayout() {
  return (
    <ThemeProvider initialLocale="ar">
      <ResponderAuthProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: '#0A192F',
            },
          }}
        />
      </ResponderAuthProvider>
    </ThemeProvider>
  );
}
