import { z, isValidJordanPhoneNumber } from '../../../../packages/validation/src/index.ts';

export const EmergencyContactSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, { message: 'اسم جهة الاتصال مطلوب / Contact name required' }),
  relationship: z.string().min(2, { message: 'صلة القرابة مطلوبة / Relationship required' }),
  phoneNumber: z.string().refine((val) => isValidJordanPhoneNumber(val), {
    message: 'رقم هاتف أردني غير صالح / Invalid Jordan phone number',
  }),
  isPrimary: z.boolean().default(false),
});

export const EmergencyMedicalInfoSchema = z.object({
  bloodType: z
    .enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'UNKNOWN'])
    .default('UNKNOWN'),
  allergies: z.array(z.string()).default([]),
  chronicConditions: z.array(z.string()).default([]),
  currentMedications: z.array(z.string()).default([]),
  organDonor: z.boolean().default(false),
  notes: z
    .string()
    .max(500, {
      message: 'الملاحظات يجب ألا تتجاوز 500 حرف / Notes must not exceed 500 characters',
    })
    .optional(),
});

export const PrivacyPreferencesSchema = z.object({
  shareLocationDuringEmergency: z.boolean().default(true),
  allowDiagnosticAnalytics: z.boolean().default(false),
  allowSmsNotifications: z.boolean().default(true),
  emergencyDataDisclosureConsent: z.boolean().default(true),
});

export type EmergencyContactFormData = {
  id?: string;
  name: string;
  relationship: string;
  phoneNumber: string;
  isPrimary?: boolean;
};

export type EmergencyMedicalInfoFormData = {
  bloodType: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'UNKNOWN';
  allergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
  organDonor: boolean;
  notes?: string;
};

export type PrivacyPreferencesFormData = {
  shareLocationDuringEmergency: boolean;
  allowDiagnosticAnalytics: boolean;
  allowSmsNotifications: boolean;
  emergencyDataDisclosureConsent: boolean;
};
