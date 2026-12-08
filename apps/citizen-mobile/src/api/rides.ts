import { apiClient } from './client';
import { RideService } from '../services/rideService';

/** Shared ride-hailing client. Demo simulator only when EXPO_PUBLIC_RIDE_DEMO=true. */
export const rideService = new RideService(apiClient, {
  demoMode: process.env.EXPO_PUBLIC_RIDE_DEMO === 'true',
});
