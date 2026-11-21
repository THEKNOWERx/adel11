import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import { OFFLINE_FIRST_AID_GUIDES } from '../data/offlineFirstAid';
import type { FirstAidGuide } from '@med-rescue/shared-types';

export function useFirstAidGuides(category?: string, searchQuery?: string) {
  return useQuery({
    queryKey: ['firstAid', category, searchQuery],
    queryFn: async (): Promise<FirstAidGuide[]> => {
      try {
        const response = await apiClient.getFirstAidGuides(category, searchQuery);
        if (response.success && response.data && response.data.length > 0) {
          return response.data;
        }
      } catch {
        // Fall back seamlessly to certified offline guides
      }

      let guides = [...OFFLINE_FIRST_AID_GUIDES];
      if (category && category !== 'all') {
        guides = guides.filter((g) => g.category === category);
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        guides = guides.filter(
          (g) =>
            g.titleAr.toLowerCase().includes(q) ||
            g.titleEn.toLowerCase().includes(q) ||
            g.summaryAr.toLowerCase().includes(q) ||
            g.summaryEn.toLowerCase().includes(q) ||
            g.stepsAr.some((s) => s.toLowerCase().includes(q)) ||
            g.stepsEn.some((s) => s.toLowerCase().includes(q))
        );
      }
      return guides;
    },
    initialData: () => {
      let guides = [...OFFLINE_FIRST_AID_GUIDES];
      if (category && category !== 'all') {
        guides = guides.filter((g) => g.category === category);
      }
      return guides;
    },
    staleTime: 60 * 60 * 1000, // 1 hour cache
  });
}

export function useFirstAidArticle(slugOrId: string) {
  return useQuery({
    queryKey: ['firstAidArticle', slugOrId],
    queryFn: async (): Promise<FirstAidGuide | null> => {
      try {
        const response = await apiClient.getFirstAidArticle(slugOrId);
        if (response.success && response.data) {
          return response.data;
        }
      } catch {
        // Fall back seamlessly to offline protocol
      }
      const match = OFFLINE_FIRST_AID_GUIDES.find(
        (g) => g.slug === slugOrId || g.id === slugOrId
      );
      return match || null;
    },
    initialData: () => {
      return (
        OFFLINE_FIRST_AID_GUIDES.find(
          (g) => g.slug === slugOrId || g.id === slugOrId
        ) || null
      );
    },
    staleTime: 60 * 60 * 1000,
  });
}
