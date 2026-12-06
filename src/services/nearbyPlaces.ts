// SafeHer Nearby Police Stations, Hospitals & Safe Zones Lookup (OpenStreetMap Overpass API)

export type SafePlaceCategory = 'police' | 'hospital' | 'fire_station';

export interface NearbyPlace {
  id: string;
  name: string;
  category: SafePlaceCategory;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  directionsUrl: string;
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

interface OverpassElement {
  id: number | string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export function parseOverpassElements(
  elements: OverpassElement[],
  originLat: number,
  originLng: number
): NearbyPlace[] {
  if (!Array.isArray(elements)) return [];

  const places: NearbyPlace[] = [];
  for (const el of elements) {
    const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lon = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    const amenity = el.tags?.amenity || '';
    const category: SafePlaceCategory =
      amenity === 'police'
        ? 'police'
        : amenity === 'fire_station'
        ? 'fire_station'
        : 'hospital';

    const defaultLabel =
      category === 'police'
        ? 'Police Station'
        : category === 'fire_station'
        ? 'Fire & Rescue Station'
        : 'Hospital / Medical Center';

    places.push({
      id: String(el.id),
      name: el.tags?.name || el.tags?.['name:en'] || defaultLabel,
      category,
      latitude: lat,
      longitude: lon,
      distanceMeters: haversineDistanceMeters(originLat, originLng, lat, lon),
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lon.toFixed(6)}`,
    });
  }

  return places.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 15);
}

export async function fetchNearbySafePlaces(
  latitude: number,
  longitude: number,
  radiusMeters = 3500
): Promise<NearbyPlace[]> {
  const query = `
    [out:json][timeout:10];
    (
      node["amenity"="police"](around:${radiusMeters},${latitude},${longitude});
      way["amenity"="police"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"~"hospital|clinic"](around:${radiusMeters},${latitude},${longitude});
      way["amenity"~"hospital|clinic"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"="fire_station"](around:${radiusMeters},${latitude},${longitude});
    );
    out center 25;
  `;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? window.setTimeout(() => controller.abort(), 10_000) : null;

  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller?.signal,
    });
    if (!response.ok) {
      throw new Error(`Overpass API returned ${response.status}`);
    }
    const json = (await response.json()) as { elements?: OverpassElement[] };
    return parseOverpassElements(json.elements || [], latitude, longitude);
  } finally {
    if (timeout) window.clearTimeout(timeout);
  }
}
