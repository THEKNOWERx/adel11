import { z, isValidJordanPhoneNumber } from '../../../../packages/validation/src/index.ts';

/**
 * Citizen Authentication Validation Schemas
 */

export const JordanPhoneSchema = z
  .string()
  .min(9, { message: 'رقم الهاتف قصير جداً / Phone number too short' })
  .max(15, { message: 'رقم الهاتف غير صالح / Invalid phone number length' })
  .refine((val) => isValidJordanPhoneNumber(val), {
    message:
      'يرجى إدخال رقم هاتف أردني صالح يبدأ بـ 07 / Please enter a valid Jordanian phone number (07XXXXXXXX)',
  });

export const OtpSchema = z
  .string()
  .length(6, { message: 'رمز التحقق يجب أن يتكون من 6 أرقام / OTP must be exactly 6 digits' })
  .regex(/^\d+$/, { message: 'رمز التحقق يحتوي على أرقام فقط / OTP must contain only numbers' });

export const CitizenRegistrationSchema = z.object({
  fullName: z
    .string()
    .min(3, {
      message:
        'الاسم الكامل يجب أن يحتوي على 3 أحرف على الأقل / Full name must have at least 3 characters',
    })
    .max(100, { message: 'الاسم الكامل طويل جداً / Full name is too long' }),
  phoneNumber: JordanPhoneSchema,
  nationalId: z
    .string()
    .regex(/^\d{10}$/, {
      message: 'الرقم الوطني الأردني يتكون من 10 أرقام / Jordanian National ID must be 10 digits',
    })
    .optional()
    .or(z.literal('')),
  agreeToTerms: z.boolean().refine((val) => val === true, {
    message:
      'يجب الموافقة على شروط الاستخدام وسياسة الخصوصية / You must accept the terms of service',
  }),
});

export type CitizenRegistrationFormData = {
  fullName: string;
  phoneNumber: string;
  nationalId?: string;
  agreeToTerms: boolean;
};
