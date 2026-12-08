import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { EmergencyIncident } from '@med-rescue/shared-types';

export interface CreateIncidentPayload {
  category: string;
  severity_level: 'ESI_1' | 'ESI_2' | 'ESI_3' | 'ESI_4' | 'ESI_5';
  latitude: number;
  longitude: number;
  governorate: string;
  description?: string;
}

export function useCreateEmergencyIncident() {
  return useMutation({
    mutationFn: async (payload: CreateIncidentPayload): Promise<EmergencyIncident> => {
      const response = await apiClient.createEmergencyIncident(payload);

      // MANDATORY SAFETY GUARDRAIL:
      // Never claim an emergency request was delivered unless the backend explicitly confirms success
      if (!response.success || !response.data) {
        const errorMsg =
          response.error?.message ||
          'فشل إرسال طلب النجدة للخادم. يرجى الاتصال الفوري برقم طوارئ الدفاع المدني 911.';
        throw new Error(errorMsg);
      }

      return response.data;
    },
    retry: 1, // Quick single retry for emergency calls, fail fast to recommend 911 dialing
  });
}

export function useIncidentStatus(incidentId: string | null) {
  return useQuery({
    queryKey: ['incident', incidentId],
    queryFn: async (): Promise<EmergencyIncident | null> => {
      if (!incidentId) return null;
      const response = await apiClient.getIncident(incidentId);
      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'تعذر جلب حالة البلاغ');
      }
      return response.data;
    },
    enabled: !!incidentId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      // Poll every 5 seconds while in progress; stop once the incident reaches a terminal state
      if (status === 'COMPLETED' || status === 'REJECTED' || status === 'CANCELLED') return false;
      return 5000;
    },
  });
}
