import { useState, useEffect, useCallback } from 'react';
import { LocationData, LocationPermissionStatus } from '../types';
import { emergencyService } from '../services/emergency';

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

  // Check initial permission state if Permissions API is supported
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' as PermissionName }).then((res) => {
        if (res.state === 'granted') {
          requestLocation(false);
        } else if (res.state === 'denied') {
          setLocation((prev) => ({
            ...prev,
            status: 'denied',
            error: 'Location access is blocked by browser permissions.',
          }));
        } else {
          setLocation((prev) => ({ ...prev, status: 'prompt' }));
        }
      }).catch(() => {
        // Permissions query not supported or errored
        setLocation((prev) => ({ ...prev, status: 'prompt' }));
      });
    } else {
      setLocation((prev) => ({ ...prev, status: 'prompt' }));
    }
  }, []);

  const requestLocation = useCallback((highAccuracy = true): Promise<LocationData> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const errorData: LocationData = {
          latitude: null,
          longitude: null,
          accuracy: null,
          timestamp: null,
          mapUrl: '',
          status: 'unavailable',
          error: 'Geolocation is not supported by your browser or device.',
        };
        setLocation(errorData);
        resolve(errorData);
        return;
      }

      setLocation((prev) => ({ ...prev, status: 'requesting', error: null }));

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const mapUrl = emergencyService.buildGoogleMapsUrl(latitude, longitude);
          const successData: LocationData = {
            latitude,
            longitude,
            accuracy,
            timestamp: position.timestamp,
            mapUrl,
            status: 'granted',
            error: null,
          };
          setLocation(successData);
          resolve(successData);
        },
        (err) => {
          let status: LocationPermissionStatus = 'unavailable';
          let errorMessage = 'Failed to obtain device location.';

          switch (err.code) {
            case err.PERMISSION_DENIED:
              status = 'denied';
              errorMessage = 'Location permission was denied. Please allow location in your browser settings.';
              break;
            case err.POSITION_UNAVAILABLE:
              status = 'unavailable';
              errorMessage = 'Location information is temporarily unavailable from your device GPS/network.';
              break;
            case err.TIMEOUT:
              status = 'timeout';
              errorMessage = 'Location request timed out. Retrying with standard accuracy...';
              break;
          }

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
          resolve(failData);
        },
        {
          enableHighAccuracy: highAccuracy,
          timeout: 12000,
          maximumAge: 5000,
        }
      );
    });
  }, []);

  // Continuous watch mode
  const startWatch = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setIsWatching(true);

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const mapUrl = emergencyService.buildGoogleMapsUrl(latitude, longitude);
        setLocation({
          latitude,
          longitude,
          accuracy,
          timestamp: position.timestamp,
          mapUrl,
          status: 'granted',
          error: null,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocation((prev) => ({
            ...prev,
            status: 'denied',
            error: 'Location permission denied.',
          }));
          setIsWatching(false);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 3000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      setIsWatching(false);
    };
  }, []);

  return {
    location,
    isWatching,
    requestLocation,
    startWatch,
  };
}
