import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  Navigation as NavIcon, 
  RefreshCw, 
  ExternalLink, 
  Share2, 
  AlertCircle, 
  Compass, 
  ShieldCheck,
  Clock,
  Shield,
  AlertTriangle,
  Trash2,
  Route
} from 'lucide-react';
import { LocationData, DangerZoneCategory, DangerZoneReport } from '../types';
import { Badge } from '../components/Badge';
import { LeafletMap } from '../components/LeafletMap';
import { emergencyService } from '../services/emergency';
import { storageService } from '../services/storage';
import { cloudSyncService } from '../services/cloudSync';
import {
  fetchNearbySafePlaces,
  formatDistance,
  NearbyPlace,
} from '../services/nearbyPlaces';
import {
  fetchSafeRoutes,
  geocodeDestination,
  RouteOption,
} from '../services/safeRouting';
import { AppLanguage, getTranslator } from '../i18n/translations';

interface LocationMapProps {
  location: LocationData;
  language?: AppLanguage;
  onRequestLocation: () => void;
  isWatching: boolean;
  onToggleWatch: () => void;
}

export const LocationMap: React.FC<LocationMapProps> = ({
  location,
  language = 'en',
  onRequestLocation,
  isWatching,
  onToggleWatch,
}) => {
  const t = getTranslator(language);
  const hasCoordinates = location.latitude !== null && location.longitude !== null;
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlace[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [dangerZones, setDangerZones] = useState<DangerZoneReport[]>(() =>
    storageService.getDangerZones()
  );
  const [zoneLabel, setZoneLabel] = useState('');
  const [zoneCategory, setZoneCategory] = useState<DangerZoneCategory>('dark_spot');
  const [zoneNote, setZoneNote] = useState('');
  const [destQuery, setDestQuery] = useState('');
  const [safeRoutes, setSafeRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const relayEndpoint = emergencyService.resolveRelayEndpoint(
    storageService.getPreferences().backendRelayUrl
  );

  useEffect(() => {
    void cloudSyncService.pullDangerZones(relayEndpoint).then((remote) => {
      if (remote && remote.length > 0) {
        const local = storageService.getDangerZones();
        const mergedMap = new Map<string, DangerZoneReport>();
        [...remote, ...local].forEach((z) => mergedMap.set(z.id, z));
        setDangerZones(Array.from(mergedMap.values()));
      }
    });
  }, [relayEndpoint]);

  const handleFindSafeRoutes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (location.latitude === null || location.longitude === null || !destQuery.trim()) return;
    setIsRouting(true);
    setRouteError(null);
    try {
      const geo = await geocodeDestination(destQuery);
      if (!geo) {
        setRouteError('Destination not found. Try adding city/landmark name.');
        setSafeRoutes([]);
        return;
      }
      const routes = await fetchSafeRoutes({
        originLat: location.latitude,
        originLng: location.longitude,
        destLat: geo.latitude,
        destLng: geo.longitude,
        safePlaces: nearbyPlaces,
        dangerZones,
      });
      setSafeRoutes(routes);
      setSelectedRouteId(routes[0]?.id || null);
      if (routes.length === 0) {
        setRouteError('No drivable/walking routes found for this destination.');
      }
    } catch (err) {
      setRouteError(err instanceof Error ? err.message : 'Unable to calculate safe routes.');
    } finally {
      setIsRouting(false);
    }
  };

  const handleReportDangerZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (location.latitude === null || location.longitude === null || !zoneLabel.trim()) return;
    const created = storageService.addDangerZone({
      label: zoneLabel.trim(),
      category: zoneCategory,
      latitude: location.latitude,
      longitude: location.longitude,
      note: zoneNote.trim(),
    });
    void cloudSyncService.pushDangerZone(created, relayEndpoint);
    setDangerZones(storageService.getDangerZones());
    setZoneLabel('');
    setZoneNote('');
  };

  const handleDeleteDangerZone = (id: string) => {
    storageService.deleteDangerZone(id);
    void cloudSyncService.deleteRemoteDangerZone(id, relayEndpoint);
    setDangerZones(storageService.getDangerZones());
  };

  const handleFindNearbySafeZones = async () => {
    if (location.latitude === null || location.longitude === null) return;
    setIsLoadingPlaces(true);
    setPlacesError(null);
    try {
      const results = await fetchNearbySafePlaces(location.latitude, location.longitude);
      setNearbyPlaces(results);
      if (results.length === 0) {
        setPlacesError('No police stations or hospitals found within 3.5 km in OpenStreetMap.');
      }
    } catch (err) {
      setPlacesError(
        err instanceof Error ? err.message : 'Unable to fetch nearby safe zones right now.'
      );
    } finally {
      setIsLoadingPlaces(false);
    }
  };

  const handleShareLocation = async () => {
    if (!hasCoordinates) return;
    const text = `SafeHer GPS Broadcast: Current location is ${location.mapUrl} (Accuracy: ~${Math.round(location.accuracy || 0)}m)`;
    await emergencyService.shareAlert(text, location.mapUrl);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge icon={<MapPin className="w-3.5 h-3.5" />}>
              PRECISION TELEMETRY
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
            {t.pages.mapTitle}
          </h1>
          <p className="text-sm text-[#71717a] mt-0.5">
            {t.pages.mapSubtitle}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onToggleWatch}
            className={`text-xs py-2.5 px-3.5 rounded-[12px] font-medium border transition-all flex items-center gap-1.5 ${
              isWatching
                ? 'bg-[#fcedeb] border-[#cb4b39] text-[#cb4b39]'
                : 'bg-white border-[#e4e4e7] text-[#18181b] hover:bg-[#faf8f5]'
            }`}
          >
            <Compass className={`w-3.5 h-3.5 ${isWatching ? 'animate-spin' : ''}`} />
            <span>{isWatching ? 'Live Watch Active' : 'Start Continuous GPS'}</span>
          </button>

          <button
            onClick={onRequestLocation}
            disabled={location.status === 'requesting'}
            className="cream-btn-primary text-xs py-2.5 px-4"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${location.status === 'requesting' ? 'animate-spin' : ''}`} />
            <span>{hasCoordinates ? 'Refresh GPS' : 'Acquire Coordinates'}</span>
          </button>
        </div>
      </div>

      {/* Permission Warning / Error Card if any */}
      {location.error && (
        <div className="p-4 rounded-[16px] bg-[#fcedeb] border border-[#f3e8e6] flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center flex-shrink-0 text-[#cb4b39]">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#cb4b39] uppercase font-mono tracking-wider">
              Geolocation Notice
            </h4>
            <p className="text-xs text-[#18181b] mt-0.5 leading-relaxed">
              {location.error}
            </p>
          </div>
        </div>
      )}

      {/* Main Map Card */}
      <div className="cream-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-[#18181b]">OpenStreetMap Radar</span>
            <Badge variant={hasCoordinates ? 'terracotta' : 'neutral'}>
              {hasCoordinates ? 'COORDINATES VERIFIED' : 'PENDING PERMISSION'}
            </Badge>
          </div>

          {hasCoordinates && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleShareLocation}
                className="cream-btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>Share Location</span>
              </button>

              <a
                href={location.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cream-btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>Open in Google Maps</span>
              </a>
            </div>
          )}
        </div>

        {/* Map View or Empty State */}
        {hasCoordinates ? (
          <div className="space-y-4">
            <LeafletMap
              latitude={location.latitude}
              longitude={location.longitude}
              accuracy={location.accuracy}
              places={nearbyPlaces}
              dangerZones={dangerZones}
              routeCoordinates={
                safeRoutes.find((r) => r.id === selectedRouteId)?.coordinates || []
              }
              className="h-96 w-full rounded-[14px]"
            />

            {/* GPS Telemetry Metadata Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
                <span className="text-[10px] font-mono text-[#71717a] block uppercase">Latitude</span>
                <span className="text-xs font-mono font-bold text-[#18181b]">
                  {location.latitude?.toFixed(6)}°
                </span>
              </div>

              <div className="p-3 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
                <span className="text-[10px] font-mono text-[#71717a] block uppercase">Longitude</span>
                <span className="text-xs font-mono font-bold text-[#18181b]">
                  {location.longitude?.toFixed(6)}°
                </span>
              </div>

              <div className="p-3 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
                <span className="text-[10px] font-mono text-[#71717a] block uppercase">Precision Radius</span>
                <span className="text-xs font-mono font-bold text-[#cb4b39]">
                  ~{location.accuracy ? Math.round(location.accuracy) : '0'} meters
                </span>
              </div>

              <div className="p-3 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6]">
                <span className="text-[10px] font-mono text-[#71717a] block uppercase">Acquired At</span>
                <span className="text-xs font-mono font-semibold text-[#18181b] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#71717a]" />
                  {location.timestamp ? new Date(location.timestamp).toLocaleTimeString() : 'Live'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-80 rounded-[14px] border border-dashed border-[#f3e8e6] bg-[#faf8f5] flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center mb-3">
              <NavIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#18181b]">Location Permission Required</h3>
            <p className="text-xs text-[#71717a] max-w-sm mt-1 mb-4 leading-relaxed">
              SafeHer needs browser permission to retrieve your GPS coordinates for map plotting and emergency alert dispatch.
            </p>
            <button
              onClick={onRequestLocation}
              disabled={location.status === 'requesting'}
              className="cream-btn-primary text-xs py-2.5 px-5"
            >
              {location.status === 'requesting' ? 'Requesting GPS...' : 'Authorize Location Access'}
            </button>
          </div>
        )}
      </div>

      {/* Nearby Police Stations & Safe Zones */}
      {hasCoordinates && (
        <div className="cream-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="cream-icon-container">
                <Shield className="w-4 h-4 text-[#cb4b39]" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#18181b]">
                  Nearby Police Stations, Hospitals &amp; Safe Zones
                </h2>
                <p className="text-xs text-[#71717a]">
                  Queries OpenStreetMap within 3.5 km of your live coordinates.
                </p>
              </div>
            </div>

            <button
              onClick={handleFindNearbySafeZones}
              disabled={isLoadingPlaces}
              className="cream-btn-primary text-xs py-2 px-4 self-start sm:self-auto"
            >
              {isLoadingPlaces ? 'Searching...' : 'Find Nearby Safe Zones'}
            </button>
          </div>

          {placesError && (
            <p className="text-xs text-[#cb4b39] font-mono">{placesError}</p>
          )}

          {nearbyPlaces.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {nearbyPlaces.map((place) => (
                <div
                  key={place.id}
                  className="p-3 rounded-[12px] border border-[#f3e8e6] bg-[#faf8f5] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#18181b] truncate">
                      {place.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#71717a] uppercase">
                      {place.category.replace('_', ' ')} • {formatDistance(place.distanceMeters)}
                    </div>
                  </div>
                  <a
                    href={place.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cream-btn-secondary text-[11px] py-1.5 px-2.5 flex-shrink-0"
                  >
                    Directions
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Safe-Route Comparison (Day/Night Safety Score) */}
      {hasCoordinates && (
        <div className="cream-card p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="cream-icon-container">
              <Route className="w-4 h-4 text-[#cb4b39]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#18181b]">
                Safe-Route Comparison (Avoid Dark Spots &amp; Prioritize Police/Hospitals)
              </h2>
              <p className="text-xs text-[#71717a]">
                Scores alternative routes by nearby police/hospitals and avoids pinned unsafe areas.
              </p>
            </div>
          </div>

          <form onSubmit={handleFindSafeRoutes} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              value={destQuery}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder="Enter destination (e.g. Rajiv Chowk Metro, New Delhi)"
              className="cream-input text-xs flex-1"
            />
            <button type="submit" disabled={isRouting} className="cream-btn-primary text-xs py-2 px-4">
              {isRouting ? 'Scoring Routes...' : 'Compare Safe Routes'}
            </button>
          </form>

          {routeError && <p className="text-xs text-[#cb4b39] font-mono">{routeError}</p>}

          {safeRoutes.length > 0 && (
            <div className="space-y-2.5">
              {safeRoutes.map((route) => (
                <div
                  key={route.id}
                  onClick={() => setSelectedRouteId(route.id)}
                  className={`p-3.5 rounded-[12px] border cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    selectedRouteId === route.id
                      ? 'bg-emerald-50/60 border-emerald-400'
                      : 'bg-[#faf8f5] border-[#f3e8e6]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#18181b]">{route.label}</span>
                      <Badge variant={route.safetyGrade === 'Safest' ? 'success' : route.safetyGrade === 'Balanced' ? 'warning' : 'danger'}>
                        {route.safetyGrade} ({route.safetyScore}/100)
                      </Badge>
                    </div>
                    <div className="text-[11px] font-mono text-[#71717a] mt-1">
                      {formatDistance(route.distanceMeters)} • ~{Math.max(1, Math.round(route.durationSeconds / 60))} min • {route.safeSupportHits} safe hubs near • {route.dangerHits} danger zones near
                    </div>
                  </div>

                  <a
                    href={route.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cream-btn-secondary text-[11px] py-1.5 px-3 self-start sm:self-auto"
                  >
                    Start Navigation
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Community Unsafe Areas / Dark Spot Reporting */}
      {hasCoordinates && (
        <div className="cream-card p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="cream-icon-container">
              <AlertTriangle className="w-4 h-4 text-[#cb4b39]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#18181b]">
                Community Unsafe Areas &amp; Dark Spot Pins
              </h2>
              <p className="text-xs text-[#71717a]">
                Mark poorly-lit stretches, isolated alleys, or verified safe hubs at your current pin.
              </p>
            </div>
          </div>

          <form onSubmit={handleReportDangerZone} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              placeholder="Spot name (e.g. Dark Underpass)"
              value={zoneLabel}
              onChange={(e) => setZoneLabel(e.target.value)}
              className="cream-input text-xs"
            />
            <select
              value={zoneCategory}
              onChange={(e) => setZoneCategory(e.target.value as DangerZoneCategory)}
              className="cream-input text-xs"
            >
              <option value="dark_spot">Dark / No Streetlight</option>
              <option value="harassment">Harassment Hotspot</option>
              <option value="isolated">Isolated Stretch</option>
              <option value="safe_hub">Verified Safe Hub</option>
            </select>
            <input
              type="text"
              placeholder="Optional note"
              value={zoneNote}
              onChange={(e) => setZoneNote(e.target.value)}
              className="cream-input text-xs"
            />
            <button type="submit" className="cream-btn-primary text-xs py-2 justify-center">
              Pin on Map
            </button>
          </form>

          {dangerZones.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {dangerZones.map((zone) => (
                <div
                  key={zone.id}
                  className="p-3 rounded-[12px] bg-[#faf8f5] border border-[#f3e8e6] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#18181b] truncate">{zone.label}</div>
                    <div className="text-[10px] font-mono text-[#71717a] uppercase">
                      {zone.category.replace('_', ' ')} • {zone.latitude.toFixed(4)}, {zone.longitude.toFixed(4)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDangerZone(zone.id)}
                    aria-label="Remove zone pin"
                    className="p-1.5 text-[#71717a] hover:text-[#cb4b39]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Safety Notice regarding Geolocation Accuracy */}
      <div className="cream-card p-5 bg-[#faf8f5]/60 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#cb4b39] flex-shrink-0 mt-0.5" />
        <div className="text-xs text-[#52525b] space-y-1">
          <strong className="text-[#18181b] block">Accuracy &amp; Privacy Architecture</strong>
          <p>
            SafeHer queries browser Geolocation in high-accuracy GPS mode. Coordinates are saved strictly in your local device storage.
            When an alert is sent, the coordinates are included directly in the outbound SMS/share link without routing through any unverified third-party ad-tracking server.
          </p>
        </div>
      </div>
    </div>
  );
};
