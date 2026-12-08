import { isWithinJordanBounds } from '../../../../packages/validation/src/index.ts';
import type {
  Coordinates,
  JordanGovernorate,
} from '../../../../packages/shared-types/src/index.ts';

export interface LocationResult {
  coords: Coordinates | null;
  governorate: JordanGovernorate;
  isInsideJordan: boolean;
  permissionGranted: boolean;
  errorMessage?: string;
}

// Center of Amman as safety fallback if GPS is not yet acquired
const DEFAULT_AMMAN_COORDS: Coordinates = {
  latitude: 31.9539,
  longitude: 35.9106,
  accuracyMeters: 50,
};

async function getExpoLocation() {
  try {
    return await import('expo-location');
  } catch {
    return null;
  }
}

export async function requestLocationPermission(): Promise<boolean> {
  try {
    const Location = await getExpoLocation();
    if (!Location) return false;
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === Location.PermissionStatus.GRANTED;
  } catch {
    return false;
  }
}

export async function getCurrentCitizenLocation(): Promise<LocationResult> {
  try {
    const Location = await getExpoLocation();
    if (!Location) {
      return {
        coords: DEFAULT_AMMAN_COORDS,
        governorate: 'Amman',
        isInsideJordan: true,
        permissionGranted: false,
        errorMessage: 'موقع تقديري (عمان) - يرجى تمكين الـ GPS',
      };
    }

    const granted = await requestLocationPermission();
    if (!granted) {
      return {
        coords: DEFAULT_AMMAN_COORDS,
        governorate: 'Amman',
        isInsideJordan: true,
        permissionGranted: false,
        errorMessage: 'إذن تحديد الموقع غير متاح. يرجى تفعيل الـ GPS لتحديد أقرب مستشفى.',
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const coords: Coordinates = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      altitudeMeters: position.coords.altitude,
      accuracyMeters: position.coords.accuracy,
    };

    const isInsideJordan = isWithinJordanBounds(coords.latitude, coords.longitude);
    const governorate = resolveJordanGovernorate(coords.latitude, coords.longitude);

    return {
      coords,
      governorate,
      isInsideJordan,
      permissionGranted: true,
    };
  } catch (err: unknown) {
    return {
      coords: DEFAULT_AMMAN_COORDS,
      governorate: 'Amman',
      isInsideJordan: true,
      permissionGranted: false,
      errorMessage: err instanceof Error ? err.message : 'تعذر تحديد الموقع الجغرافي الدقيق',
    };
  }
}

/**
 * Approximate governorate from coordinates
 */
export function resolveJordanGovernorate(latitude: number, longitude: number): JordanGovernorate {
  if (latitude < 30.2) return 'Aqaba';
  if (latitude < 30.7) return 'Maan';
  if (latitude < 31.0) return 'Tafilah';
  if (latitude < 31.4) return 'Karak';
  if (latitude < 31.8) return 'Madaba';
  if (latitude > 32.3 && longitude > 35.8) return 'Irbid';
  if (latitude > 32.2 && longitude > 36.2) return 'Mafraq';
  if (latitude > 32.2 && longitude < 35.85) return 'Ajloun';
  if (latitude > 32.1 && longitude < 35.9) return 'Jerash';
  if (longitude > 36.0 && latitude >= 31.9) return 'Zarqa';
  if (latitude >= 31.95 && longitude < 35.85) return 'Balqa';
  return 'Amman';
}

/**
 * Calculates straight-line distance in kilometers using the Haversine formula
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
