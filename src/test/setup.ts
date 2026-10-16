import '@testing-library/jest-dom';

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Mock navigator.vibrate
if (!navigator.vibrate) {
  navigator.vibrate = () => true;
}

// Mock navigator.geolocation
const mockGeolocation = {
  getCurrentPosition: (success: (pos: GeolocationPosition) => void) => {
    success({
      coords: {
        latitude: 28.6139,
        longitude: 77.2090,
        accuracy: 12,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      } as unknown as GeolocationCoordinates,
      timestamp: Date.now(),
    } as unknown as GeolocationPosition);
  },
  watchPosition: () => 1,
  clearWatch: () => {},
};

Object.defineProperty(navigator, 'geolocation', {
  value: mockGeolocation,
  writable: true,
});
