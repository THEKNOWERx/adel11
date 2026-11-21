/**
 * MED-RESCUE Universal Validation Rules
 * Contains validation helpers for geographical boundaries, regional phone formats,
 * safety guardrail checks, and schema validation.
 */

export * from './schemaBuilder.ts';

/**
 * Jordan Geographic Bounding Box (WGS84 EPSG:4326)
 * Latitude range: ~29.18 to ~33.38
 * Longitude range: ~34.95 to ~39.30
 */
export const JORDAN_GEO_BOUNDS = {
  minLat: 29.18,
  maxLat: 33.38,
  minLng: 34.95,
  maxLng: 39.30,
} as const;

/**
 * Validates if coordinates fall within the Hashemite Kingdom of Jordan borders.
 */
export function isWithinJordanBounds(latitude: number, longitude: number): boolean {
  return (
    latitude >= JORDAN_GEO_BOUNDS.minLat &&
    latitude <= JORDAN_GEO_BOUNDS.maxLat &&
    longitude >= JORDAN_GEO_BOUNDS.minLng &&
    longitude <= JORDAN_GEO_BOUNDS.maxLng
  );
}

/**
 * Validates Jordanian mobile numbers (e.g. Zain, Orange, Umniah):
 * Matches formats:
 * - International: +9627XXXXXXXX or 009627XXXXXXXX
 * - Local: 07XXXXXXXX
 */
export const JORDAN_PHONE_REGEX = /^(?:\+962|00962|0)?7[789]\d{7}$/;

export function isValidJordanPhoneNumber(phone: string): boolean {
  const cleanPhone = phone.replace(/[\s\-()]/g, '');
  return JORDAN_PHONE_REGEX.test(cleanPhone);
}

/**
 * Validates emergency dispatch safety mode.
 * Production must reject mock dispatch, development must reject unconfirmed live dispatch.
 */
export function isDispatchConfigurationValid(mode: string, env: string): boolean {
  if (env === 'production' && mode === 'mock') {
    return false;
  }
  if (env !== 'production' && mode === 'live') {
    return false; // Safety barrier against accidental 911 dispatch from non-prod
  }
  return true;
}
