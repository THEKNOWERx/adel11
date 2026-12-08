import { RideOfferService } from '../services/rideOfferService.ts';
import { responderApiClient } from './client.ts';

export const rideOfferService = new RideOfferService(responderApiClient);
