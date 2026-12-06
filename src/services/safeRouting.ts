// SafeHer Safe-Route Comparison & Safety Scoring (OSRM + Nominatim + Local Danger/Safe Pins)
import { DangerZoneReport } from '../types';
import { NearbyPlace, haversineDistanceMeters } from './nearbyPlaces';

export interface RouteOption {
  id: string;
  label: string;
  distanceMeters: number;
  durationSeconds: number;
  safetyScore: number;
  safetyGrade: 'Safest' | 'Balanced' | 'Caution';
  dangerHits: number;
  safeSupportHits: number;
  coordinates: Array<{ latitude: number; longitude: number }>;
  googleMapsUrl: string;
}

export function scoreRouteSafety(
  coordinates: Array<{ latitude: number; longitude: number }>,
  safePlaces: NearbyPlace[],
  dangerZones: DangerZoneReport[]
): { safetyScore: number; safetyGrade: RouteOption['safetyGrade']; dangerHits: number; safeSupportHits: number } {
  let score = 70;
  let dangerHits = 0;
  let safeSupportHits = 0;

  // Sample up to 25 evenly spaced waypoints along the route
  const step = Math.max(1, Math.floor(coordinates.length / 25));
  const sampled = coordinates.filter((_, idx) => idx % step === 0);

  for (const place of safePlaces) {
    const nearRoute = sampled.some(
      (pt) => haversineDistanceMeters(pt.latitude, pt.longitude, place.latitude, place.longitude) <= 450
    );
    if (nearRoute) {
      safeSupportHits += 1;
      score += place.category === 'police' ? 10 : 6;
    }
  }

  for (const zone of dangerZones) {
    const nearRoute = sampled.some(
      (pt) => haversineDistanceMeters(pt.latitude, pt.longitude, zone.latitude, zone.longitude) <= 350
    );
    if (nearRoute) {
      if (zone.category === 'safe_hub') {
        safeSupportHits += 1;
        score += 8;
      } else {
        dangerHits += 1;
        score -= zone.category === 'harassment' ? 28 : 20;
      }
    }
  }

  const clamped = Math.max(5, Math.min(100, score));
  const safetyGrade: RouteOption['safetyGrade'] =
    clamped >= 75 ? 'Safest' : clamped >= 50 ? 'Balanced' : 'Caution';

  return { safetyScore: clamped, safetyGrade, dangerHits, safeSupportHits };
}

export async function geocodeDestination(
  query: string
): Promise<{ latitude: number; longitude: number; displayName: string } | null> {
  const clean = query.trim();
  if (!clean) return null;

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(clean)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return null;
  const list = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
  if (!Array.isArray(list) || list.length === 0) return null;

  return {
    latitude: parseFloat(list[0].lat),
    longitude: parseFloat(list[0].lon),
    displayName: list[0].display_name,
  };
}

export async function fetchSafeRoutes(params: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  safePlaces: NearbyPlace[];
  dangerZones: DangerZoneReport[];
}): Promise<RouteOption[]> {
  const { originLat, originLng, destLat, destLng, safePlaces, dangerZones } = params;
  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?alternatives=true&overview=full&geometries=geojson`;

  const response = await fetch(osrmUrl);
  if (!response.ok) {
    throw new Error(`Routing service returned ${response.status}`);
  }
  const data = (await response.json()) as {
    routes?: Array<{
      distance: number;
      duration: number;
      geometry?: { coordinates?: Array<[number, number]> };
    }>;
  };

  const routes = Array.isArray(data.routes) ? data.routes : [];
  const mapsBase = `https://www.google.com/maps/dir/?api=1&origin=${originLat.toFixed(6)},${originLng.toFixed(6)}&destination=${destLat.toFixed(6)},${destLng.toFixed(6)}`;

  return routes
    .map((r, index) => {
      const coords = (r.geometry?.coordinates || []).map(([lng, lat]) => ({
        latitude: lat,
        longitude: lng,
      }));
      const scored = scoreRouteSafety(coords, safePlaces, dangerZones);
      return {
        id: `route-${index + 1}`,
        label: index === 0 ? 'Primary Route' : `Alternative Route ${index}`,
        distanceMeters: Math.round(r.distance),
        durationSeconds: Math.round(r.duration),
        coordinates: coords,
        googleMapsUrl: mapsBase,
        ...scored,
      };
    })
    .sort((a, b) => b.safetyScore - a.safetyScore);
}
