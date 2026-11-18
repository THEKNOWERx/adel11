import { Stack } from 'expo-router';

export default function ResponderLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#D32F2F',
        },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    />
  );
}
