// SafeHer Smart Journey Route Deviation & Unusual Stop Detector
import { SafetyJourneyState } from '../types';
import { haversineDistanceMeters } from './nearbyPlaces';

export interface JourneyAnomalyResult {
  movedDistanceMeters: number;
  isUnusualStop: boolean;
  isRouteDeviation: boolean;
  reason: string | null;
}

export function evaluateJourneySafety(params: {
  journey: SafetyJourneyState;
  currentLatitude: number;
  currentLongitude: number;
  nowMs?: number;
  maxStopMinutes?: number;
  maxDeviationMeters?: number;
}): JourneyAnomalyResult {
  const {
    journey,
    currentLatitude,
    currentLongitude,
    nowMs = Date.now(),
    maxStopMinutes = 5,
    maxDeviationMeters = 1500,
  } = params;

  const prevPoint = journey.lastKnownPoint || journey.startCoords;
  const movedDistanceMeters = prevPoint
    ? haversineDistanceMeters(
        prevPoint.latitude,
        prevPoint.longitude,
        currentLatitude,
        currentLongitude
      )
    : 0;

  const lastMovedAt = journey.lastMovedAt || new Date(journey.startedAt).getTime();
  const idleMinutes = (nowMs - lastMovedAt) / 60_000;

  // Detect stationary stop >= maxStopMinutes during a motorized ride
  const isMotorized = journey.rideType === 'cab' || journey.rideType === 'auto' || journey.rideType === 'bus';
  const isUnusualStop =
    Boolean(prevPoint) &&
    isMotorized &&
    movedDistanceMeters < 35 &&
    idleMinutes >= maxStopMinutes;

  // Detect severe route deviation when both start and destination coords are known
  let isRouteDeviation = false;
  if (journey.startCoords && journey.destinationCoords) {
    const plannedDist = haversineDistanceMeters(
      journey.startCoords.latitude,
      journey.startCoords.longitude,
      journey.destinationCoords.latitude,
      journey.destinationCoords.longitude
    );
    const distFromStart = haversineDistanceMeters(
      journey.startCoords.latitude,
      journey.startCoords.longitude,
      currentLatitude,
      currentLongitude
    );
    const distToDest = haversineDistanceMeters(
      currentLatitude,
      currentLongitude,
      journey.destinationCoords.latitude,
      journey.destinationCoords.longitude
    );

    // Triangle inequality excess distance from direct corridor
    const detourMeters = distFromStart + distToDest - plannedDist;
    if (detourMeters > maxDeviationMeters) {
      isRouteDeviation = true;
    }
  }

  let reason: string | null = null;
  if (isRouteDeviation) {
    reason = 'Route deviation detected — you appear significantly off the planned corridor.';
  } else if (isUnusualStop) {
    reason = `Vehicle stationary for ${Math.round(idleMinutes)} min during ${journey.rideType || 'ride'}.`;
  }

  return {
    movedDistanceMeters,
    isUnusualStop,
    isRouteDeviation,
    reason,
  };
}
