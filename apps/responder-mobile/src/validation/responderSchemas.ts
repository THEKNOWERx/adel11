/**
 * Zod-compatible validation schemas for MED-RESCUE Responder Mobile
 */

import {
  z,
  JORDAN_PHONE_REGEX,
  isWithinJordanBounds,
  isValidJordanPhoneNumber,
} from '../../../../packages/validation/src/index.ts';

export { isValidJordanPhoneNumber, isWithinJordanBounds };

/**
 * Responder Login Form Schema: Jordan Phone + Syndicate / License ID
 */
export const ResponderLoginSchema = z.object({
  phoneNumber: z
    .string()
    .regex(JORDAN_PHONE_REGEX, 'يرجى إدخال رقم هاتف أردني صحيح (مثال: 0791234567)'),
  licenseNumber: z
    .string()
    .min(4, 'رقم ترخيص النقابة / مزاولة المهنة مطلوب (على الأقل 4 خانات)'),
});

/**
 * 6-digit numeric OTP verification code
 */
export const ResponderOtpSchema = z.object({
  otpCode: z
    .string()
    .length(6, 'رمز التحقق يجب أن يتكون من 6 أرقام')
    .regex(/^\d{6}$/, 'رمز التحقق يجب أن يحتوي على أرقام فقط'),
});

/**
 * Incident Operational Status update schema
 */
export const IncidentStatusTransitionSchema = z.object({
  toStatus: z.enum([
    'ACCEPTED',
    'EN_ROUTE',
    'ARRIVED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
  ] as const),
  notes: z.string().optional(),
});

/**
 * Operational Note schema (Zero diagnostic assumptions)
 */
export const IncidentOperationalNoteSchema = z.object({
  noteType: z.enum([
    'OPERATIONAL',
    'HANDOVER_RECORD',
    'FIRST_AID_ACTION',
    'DISPATCHER_LOG',
  ] as const),
  content: z.string().min(3, 'محتوى الملاحظة الميدانية مطلوب'),
});

/**
 * Duty & Radius toggle schema
 */
export const DutyToggleSchema = z.object({
  isOnDuty: z.boolean(),
});
