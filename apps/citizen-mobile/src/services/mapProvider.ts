import { isWithinJordanBounds } from '../../../../packages/validation/src/index.ts';

export type SupportedMapProvider = 'google' | 'apple' | 'open_street_map' | 'offline_grid';

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface MapMarkerItem {
  id: string;
  latitude: number;
  longitude: number;
  titleAr: string;
  titleEn: string;
  type: string;
  isOpen247: boolean;
  hasEmergencyRoom: boolean;
  freshnessStatus: 'FRESH' | 'REVIEW_REQUIRED' | 'STALE' | 'UNVERIFIED';
  distanceKm?: number;
}

// Center of the Hashemite Kingdom of Jordan (Amman capital region)
export const JORDAN_DEFAULT_REGION: MapRegion = {
  latitude: 31.9539,
  longitude: 35.9106,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

async function getRN() {
  try {
    return await import('react-native');
  } catch {
    return null;
  }
}

/**
 * Approved Map Provider Abstraction
 * Shields the application against SDK failures, missing proprietary tokens, and vendor lock-in.
 */
export class MapProviderAdapter {
  private provider: SupportedMapProvider;

  constructor(provider: SupportedMapProvider = 'google') {
    this.provider = provider;
  }

  public getActiveProvider(): SupportedMapProvider {
    return this.provider;
  }

  public setProvider(provider: SupportedMapProvider): void {
    this.provider = provider;
  }

  /**
   * Safe navigation handoff to native OS mapping engine (Google Maps, Apple Maps, or Waze).
   */
  public static async launchTurnByTurnNavigation(
    destinationLat: number,
    destinationLng: number,
    facilityName: string = 'Medical Facility',
  ): Promise<boolean> {
    if (!isWithinJordanBounds(destinationLat, destinationLng)) {
      const rn = await getRN();
      if (rn) {
        rn.Alert.alert(
          'خطأ في الإحداثيات / Coordinate Error',
          'موقع المنشأة يقع خارج حدود المملكة الأردنية الهاشمية.',
        );
      }
      return false;
    }

    const encodedName = encodeURIComponent(facilityName);
    const appleUrl = `maps://app?daddr=${destinationLat},${destinationLng}&q=${encodedName}&dirflg=d`;
    const googleAppUrl = `google.navigation:q=${destinationLat},${destinationLng}&mode=d`;
    const webFallbackUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationLat},${destinationLng}`;

    const rn = await getRN();
    if (!rn) {
      // In non-RN environment, return true if coordinates are valid
      return true;
    }

    try {
      if (rn.Platform.OS === 'ios') {
        const canApple = await rn.Linking.canOpenURL(appleUrl);
        if (canApple) {
          await rn.Linking.openURL(appleUrl);
          return true;
        }
      } else if (rn.Platform.OS === 'android') {
        const canGoogle = await rn.Linking.canOpenURL(googleAppUrl);
        if (canGoogle) {
          await rn.Linking.openURL(googleAppUrl);
          return true;
        }
      }

      // Universal browser web fallback
      await rn.Linking.openURL(webFallbackUrl);
      return true;
    } catch {
      rn.Alert.alert(
        'الملاحة / Navigation',
        `الإحداثيات: ${destinationLat}, ${destinationLng}\nتعذر فتح تطبيق الملاحة تلقائياً.`,
      );
      return false;
    }
  }

  /**
   * Category color styling for map markers
   */
  public static getMarkerPinColor(type: string, is247: boolean): string {
    switch (type.toUpperCase()) {
      case 'EMERGENCY_HOSPITAL':
        return '#D32F2F'; // Alert Red
      case 'PUBLIC_HOSPITAL':
      case 'PRIVATE_HOSPITAL':
        return '#0A2540'; // Deep Navy
      case 'COMPREHENSIVE_CENTER':
      case 'PRIMARY_CENTER':
        return '#0D9488'; // Medical Teal
      case 'PHARMACY_24_7':
        return '#059669'; // Green
      case 'AMBULANCE_STATION':
        return '#C2410C'; // Emergency Amber/Orange
      case 'POISON_CENTER':
        return '#7C3AED'; // Purple
      default:
        return is247 ? '#D32F2F' : '#0A2540';
    }
  }

  /**
   * Freshness badge colors and labels
   */
  public static getFreshnessBadge(status: string): {
    labelAr: string;
    labelEn: string;
    color: string;
    bgColor: string;
  } {
    switch (status) {
      case 'FRESH':
        return {
          labelAr: 'بيانات حديثة موثقة',
          labelEn: 'Verified Fresh',
          color: '#065F46',
          bgColor: '#ECFDF5',
        };
      case 'REVIEW_REQUIRED':
        return {
          labelAr: 'بحاجة لمراجعة دورية',
          labelEn: 'Update Due',
          color: '#92400E',
          bgColor: '#FEF3C7',
        };
      case 'STALE':
      case 'UNVERIFIED':
      default:
        return {
          labelAr: 'بيانات قيد المراجعة',
          labelEn: 'Under Review',
          color: '#991B1B',
          bgColor: '#FEE2E2',
        };
    }
  }
}
