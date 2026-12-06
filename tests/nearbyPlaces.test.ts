import { describe, it, expect } from 'vitest';
import {
  haversineDistanceMeters,
  formatDistance,
  parseOverpassElements,
} from '../src/services/nearbyPlaces';

describe('SafeHer Nearby Safe Zones Service', () => {
  it('computes accurate haversine distance and formats meters/km', () => {
    const dist = haversineDistanceMeters(28.6139, 77.209, 28.618, 77.212);
    expect(dist).toBeGreaterThan(400);
    expect(dist).toBeLessThan(700);
    expect(formatDistance(450)).toBe('450 m');
    expect(formatDistance(1550)).toBe('1.6 km');
  });

  it('parses and sorts Overpass police/hospital elements by distance', () => {
    const parsed = parseOverpassElements(
      [
        {
          id: 101,
          lat: 28.63,
          lon: 77.22,
          tags: { amenity: 'hospital', name: 'City Hospital' },
        },
        {
          id: 102,
          center: { lat: 28.615, lon: 77.21 },
          tags: { amenity: 'police', name: 'Connaught Place Police Station' },
        },
      ],
      28.6139,
      77.209
    );

    expect(parsed).toHaveLength(2);
    expect(parsed[0].category).toBe('police');
    expect(parsed[0].name).toBe('Connaught Place Police Station');
    expect(parsed[0].directionsUrl).toContain('destination=28.615000,77.210000');
    expect(parsed[0].distanceMeters).toBeLessThan(parsed[1].distanceMeters);
  });
});
