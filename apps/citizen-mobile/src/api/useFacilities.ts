import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import { VERIFIED_JORDAN_FACILITIES } from '../data/jordanFacilitiesData';
import { calculateDistanceKm } from '../services/locationService';
import type { HealthcareFacility } from '@med-rescue/shared-types';

export interface UseFacilitiesParams {
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  type?: string;
  governorate?: string;
  searchQuery?: string;
}

export function useFacilities(params: UseFacilitiesParams = {}) {
  return useQuery({
    queryKey: ['facilities', params],
    queryFn: async (): Promise<HealthcareFacility[]> => {
      try {
        const response = await apiClient.getFacilities({
          latitude: params.latitude,
          longitude: params.longitude,
          radiusKm: params.radiusKm,
          type: params.type,
          governorate: params.governorate,
        });

        if (response.success && response.data && response.data.length > 0) {
          return response.data;
        }
      } catch {
        // Fall back to verified local baseline if backend unavailable or offline
      }

      // Filter and compute distances locally against verified baseline
      let facilities = [...VERIFIED_JORDAN_FACILITIES];

      if (params.type) {
        facilities = facilities.filter((f) => f.type === params.type);
      }
      if (params.governorate) {
        facilities = facilities.filter(
          (f) => f.governorate.toLowerCase() === params.governorate?.toLowerCase(),
        );
      }
      if (params.searchQuery) {
        const q = params.searchQuery.toLowerCase();
        facilities = facilities.filter(
          (f) =>
            f.nameAr.toLowerCase().includes(q) ||
            f.nameEn.toLowerCase().includes(q) ||
            f.addressAr.toLowerCase().includes(q) ||
            f.addressEn.toLowerCase().includes(q),
        );
      }

      if (params.latitude && params.longitude) {
        facilities = facilities
          .map((f) => ({
            ...f,
            distanceKm: calculateDistanceKm(
              params.latitude!,
              params.longitude!,
              f.latitude,
              f.longitude,
            ),
          }))
          .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
      }

      return facilities;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });
}

export function useFacility(facilityId: string) {
  return useQuery({
    queryKey: ['facility', facilityId],
    queryFn: async (): Promise<HealthcareFacility> => {
      try {
        const response = await apiClient.getFacility(facilityId);
        if (response.success && response.data) {
          return response.data;
        }
      } catch {
        // Fallback to local
      }

      const found = VERIFIED_JORDAN_FACILITIES.find((f) => f.id === facilityId);
      if (!found) {
        throw new Error('المنشأة الطبية غير موجودة / Facility not found');
      }
      return found;
    },
    staleTime: 10 * 60 * 1000,
  });
}
