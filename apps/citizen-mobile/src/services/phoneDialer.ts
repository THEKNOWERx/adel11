import { Linking, Alert, Platform } from 'react-native';

/**
 * Native Phone Dialer Helper for Emergency Calling in Jordan
 * Life-Safety Rule: Direct emergency calling must NEVER be blocked by authentication or registration.
 */
export async function callEmergencyCivilDefense(): Promise<void> {
  const emergencyNumber = '911';
  const url = `tel:${emergencyNumber}`;

  try {
    const supported = await Linking.canOpenURL(url);
    if (supported || Platform.OS !== 'web') {
      await Linking.openURL(url);
    } else {
      Alert.alert(
        'اتصال الطوارئ / Emergency Call',
        'يرجى الاتصال فوراً برقم طوارئ الدفاع المدني الأردني: 911\nPlease dial Jordan Civil Defense directly: 911',
      );
    }
  } catch {
    Alert.alert(
      'اتصال الطوارئ / Emergency Call',
      'يرجى الاتصال فوراً برقم طوارئ الدفاع المدني الأردني: 911\nPlease dial Jordan Civil Defense directly: 911',
    );
  }
}

export async function callPhoneNumber(phone: string): Promise<void> {
  // Tel-URI injection defense: sanitize strictly to digits and optional leading '+'
  const cleanPhone = phone.trim().replace(/[^\d+]/g, '');
  if (!cleanPhone) {
    Alert.alert('خطأ / Error', 'رقم الهاتف غير صالح\nInvalid telephone number');
    return;
  }
  const url = `tel:${cleanPhone}`;

  try {
    const supported = await Linking.canOpenURL(url);
    if (supported || Platform.OS !== 'web') {
      await Linking.openURL(url);
    } else {
      Alert.alert('الاتصال', `رقم الهاتف: ${cleanPhone}`);
    }
  } catch {
    Alert.alert('الاتصال', `رقم الهاتف: ${cleanPhone}`);
  }
}
