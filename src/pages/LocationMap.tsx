import React from 'react';
import { 
  MapPin, 
  Navigation as NavIcon, 
  RefreshCw, 
  ExternalLink, 
  Share2, 
  AlertCircle, 
  Compass, 
  ShieldCheck,
  Clock
} from 'lucide-react';
import { LocationData } from '../types';
import { Badge } from '../components/Badge';
import { LeafletMap } from '../components/LeafletMap';
import { emergencyService } from '../services/emergency';

interface LocationMapProps {
  location: LocationData;
  onRequestLocation: () => void;
  isWatching: boolean;
  onToggleWatch: () => void;
}

export const LocationMap: React.FC<LocationMapProps> = ({
  location,
  onRequestLocation,
  isWatching,
  onToggleWatch,
}) => {
  const hasCoordinates = location.latitude !== null && location.longitude !== null;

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
            Live Location &amp; OpenStreetMap
          </h1>
          <p className="text-sm text-[#71717a] mt-0.5">
            Browser Geolocation coordinates rendered via OpenStreetMap and shareable via Google Maps.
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
