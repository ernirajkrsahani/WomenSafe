import { useState, useEffect, useCallback, useRef } from 'react';
import { LocationData, LocationPermissionStatus } from '../types';
import { emergencyService } from '../services/emergency';
import { nativeBridge } from '../services/nativeBridge';

function mapLocationError(err: unknown): {
  status: LocationPermissionStatus;
  errorMessage: string;
} {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code: number }).code;
    if (code === 1) {
      return {
        status: 'denied',
        errorMessage: 'Location permission was denied. Please allow location access in device/browser settings.',
      };
    }
    if (code === 2) {
      return {
        status: 'unavailable',
        errorMessage: 'Location information is temporarily unavailable from device GPS/network.',
      };
    }
    if (code === 3) {
      return {
        status: 'timeout',
        errorMessage: 'Location request timed out. Please retry with GPS enabled.',
      };
    }
  }

  const message = err instanceof Error ? err.message : 'Failed to obtain device location.';
  if (/denied|permission/i.test(message)) {
    return { status: 'denied', errorMessage: message };
  }
  return { status: 'unavailable', errorMessage: message };
}

export function useLocation() {
  const [location, setLocation] = useState<LocationData>({
    latitude: null,
    longitude: null,
    accuracy: null,
    timestamp: null,
    mapUrl: '',
    status: 'idle',
    error: null,
  });

  const [isWatching, setIsWatching] = useState<boolean>(false);
  const watchCleanupRef = useRef<(() => void) | null>(null);

  const requestLocation = useCallback(async (highAccuracy = true): Promise<LocationData> => {
    setLocation((prev) => ({ ...prev, status: 'requesting', error: null }));

    try {
      const pos = await nativeBridge.getCurrentPosition(highAccuracy);
      const mapUrl = emergencyService.buildGoogleMapsUrl(pos.latitude, pos.longitude);
      const successData: LocationData = {
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracy: pos.accuracy,
        timestamp: pos.timestamp,
        mapUrl,
        status: 'granted',
        error: null,
      };
      setLocation(successData);
      return successData;
    } catch (err) {
      const { status, errorMessage } = mapLocationError(err);
      const failData: LocationData = {
        latitude: null,
        longitude: null,
        accuracy: null,
        timestamp: null,
        mapUrl: '',
        status,
        error: errorMessage,
      };
      setLocation(failData);
      return failData;
    }
  }, []);

  // Check initial permission state
  useEffect(() => {
    let active = true;
    void nativeBridge.ensureLocationPermission().then((perm) => {
      if (!active) return;
      if (perm === 'granted') {
        void requestLocation(false);
      } else if (perm === 'denied') {
        setLocation((prev) => ({
          ...prev,
          status: 'denied',
          error: 'Location access is blocked by permissions.',
        }));
      } else {
        setLocation((prev) => ({ ...prev, status: 'prompt' }));
      }
    });
    return () => {
      active = false;
    };
  }, [requestLocation]);

  const stopWatch = useCallback(() => {
    if (watchCleanupRef.current) {
      watchCleanupRef.current();
      watchCleanupRef.current = null;
    }
    setIsWatching(false);
  }, []);

  // Toggle continuous watch mode cleanly
  const startWatch = useCallback(() => {
    if (watchCleanupRef.current) {
      stopWatch();
      return;
    }

    setIsWatching(true);
    void nativeBridge
      .watchPosition(
        (pos) => {
          const mapUrl = emergencyService.buildGoogleMapsUrl(pos.latitude, pos.longitude);
          setLocation({
            latitude: pos.latitude,
            longitude: pos.longitude,
            accuracy: pos.accuracy,
            timestamp: pos.timestamp,
            mapUrl,
            status: 'granted',
            error: null,
          });
        },
        (err) => {
          const { status, errorMessage } = mapLocationError(err);
          if (status === 'denied') {
            setLocation((prev) => ({ ...prev, status: 'denied', error: errorMessage }));
            stopWatch();
          }
        }
      )
      .then((cleanup) => {
        watchCleanupRef.current = cleanup;
      });
  }, [stopWatch]);

  useEffect(() => {
    return () => {
      if (watchCleanupRef.current) {
        watchCleanupRef.current();
      }
    };
  }, []);

  return {
    location,
    isWatching,
    requestLocation,
    startWatch,
    stopWatch,
  };
}
