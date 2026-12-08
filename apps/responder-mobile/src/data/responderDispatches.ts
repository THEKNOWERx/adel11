/**
 * Sample Operational Dispatches & Activity History for MED-RESCUE Responders
 * Validated strictly within Jordan geographical boundaries.
 * High-urgency ESI classification and zero private medical record exposure.
 */

import type {
  EmergencyIncident,
  IncidentNote,
} from '../../../../packages/shared-types/src/index.ts';

export const SAMPLE_ASSIGNED_INCIDENTS: EmergencyIncident[] = [
  {
    id: 'inc-amman-101',
    incidentNumber: 'JO-AMM-2026-0042',
    category: 'CARDIAC',
    severityLevel: 'ESI_1',
    governorate: 'Amman',
    latitude: 31.9566,
    longitude: 35.9122, // 3rd Circle, Jabal Amman
    status: 'ASSIGNED',
    description:
      'اشتباه توقف قلب وتنفس - شخص فاقد للوعي في مبنى تجاري، جاري إجراء الإنعاش القلبي الرئوي من قبل المارة',
    assignedResponderId: 'current-responder',
    reportedAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(), // 3 mins ago
  },
  {
    id: 'inc-amman-102',
    incidentNumber: 'JO-AMM-2026-0039',
    category: 'CHOKING',
    severityLevel: 'ESI_2',
    governorate: 'Amman',
    latitude: 31.9753,
    longitude: 35.8587, // Khalda / Um Uthaina
    status: 'ACCEPTED',
    description: 'انسداد مجرى الهواء لطاعن في السن أثناء تناول الطعام - صعوبة تنفس حادة',
    assignedResponderId: 'current-responder',
    reportedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'inc-amman-103',
    incidentNumber: 'JO-AMM-2026-0035',
    category: 'TRAUMA',
    severityLevel: 'ESI_2',
    governorate: 'Amman',
    latitude: 31.9632,
    longitude: 35.9014, // 7th Circle / Zahran
    status: 'COMPLETED',
    description:
      'نزيف حاد ناتج عن حادث دهس مروري - تم تطبيق عاصبة شريانية والتحويل إلى مستشفى الأردن',
    assignedResponderId: 'current-responder',
    reportedAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
];

export const SAMPLE_INCIDENT_NOTES: Record<string, IncidentNote[]> = {
  'inc-amman-101': [
    {
      id: 'note-1',
      incidentId: 'inc-amman-101',
      authorUserId: 'disp-01',
      authorName: 'غرفة القيادة والسيطرة 911',
      authorRole: 'dispatcher',
      noteType: 'DISPATCHER_LOG',
      content:
        'تم توجيه أقرب وحدة مسعف ميداني دراجة نارية - الإشغال المروري كثيف في منطقة الدوار الثالث',
      createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    },
    {
      id: 'note-2',
      incidentId: 'inc-amman-101',
      authorUserId: 'current-responder',
      authorName: 'المسعف الميداني',
      authorRole: 'verified_responder',
      noteType: 'OPERATIONAL',
      content: 'تم قبول البلاغ والانطلاق فوراً، جهاز صدمات القلب الآلي (AED) جاهز للتشغيل',
      createdAt: new Date(Date.now() - 1 * 60 * 1000).toISOString(),
    },
  ],
};
