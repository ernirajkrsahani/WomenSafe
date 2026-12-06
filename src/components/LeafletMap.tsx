import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { NearbyPlace } from '../services/nearbyPlaces';
import { DangerZoneReport } from '../types';

interface LeafletMapProps {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  places?: NearbyPlace[];
  dangerZones?: DangerZoneReport[];
  breadcrumbs?: Array<{ latitude: number; longitude: number }>;
  routeCoordinates?: Array<{ latitude: number; longitude: number }>;
  className?: string;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  latitude,
  longitude,
  accuracy,
  places = [],
  dangerZones = [],
  breadcrumbs = [],
  routeCoordinates = [],
  className = 'h-72 w-full',
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const placesLayerRef = useRef<L.LayerGroup | null>(null);
  const pathLayerRef = useRef<L.Polyline | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (latitude === null || longitude === null) return;

    const customIcon = L.divIcon({
      className: 'custom-leaflet-marker',
      html: `
        <div style="
          width: 28px;
          height: 28px;
          background-color: #cb4b39;
          border: 3px solid #ffffff;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 8px; height: 8px; background-color: #ffffff; border-radius: 50%;"></div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [latitude, longitude],
        zoom: 15,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker([latitude, longitude], { icon: customIcon })
        .addTo(map)
        .bindPopup(
          `<b>Detected Position</b><br/>Accuracy: ~${accuracy ? Math.round(accuracy) : 'unknown'}m`
        )
        .openPopup();

      markerRef.current = marker;

      if (accuracy) {
        const circle = L.circle([latitude, longitude], {
          radius: accuracy,
          color: '#cb4b39',
          fillColor: '#fcedeb',
          fillOpacity: 0.25,
          weight: 1.5,
        }).addTo(map);
        circleRef.current = circle;
      }

      placesLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    } else {
      const map = mapInstanceRef.current;
      map.setView([latitude, longitude], map.getZoom());

      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
        markerRef.current.setPopupContent(
          `<b>Detected Position</b><br/>Accuracy: ~${accuracy ? Math.round(accuracy) : 'unknown'}m`
        );
      } else {
        markerRef.current = L.marker([latitude, longitude], { icon: customIcon }).addTo(map);
      }

      if (circleRef.current) {
        circleRef.current.setLatLng([latitude, longitude]);
        if (accuracy) circleRef.current.setRadius(accuracy);
      } else if (accuracy) {
        circleRef.current = L.circle([latitude, longitude], {
          radius: accuracy,
          color: '#cb4b39',
          fillColor: '#fcedeb',
          fillOpacity: 0.25,
          weight: 1.5,
        }).addTo(map);
      }
    }

    // Update nearby Safe Zone pins
    if (placesLayerRef.current) {
      placesLayerRef.current.clearLayers();
      for (const place of places) {
        const color =
          place.category === 'police'
            ? '#1d4ed8'
            : place.category === 'fire_station'
            ? '#ea580c'
            : '#059669';
        const badgeText =
          place.category === 'police'
            ? 'P'
            : place.category === 'fire_station'
            ? 'F'
            : 'H';

        const icon = L.divIcon({
          className: 'safe-zone-marker',
          html: `<div style="width:24px;height:24px;border-radius:50%;background:${color};color:#fff;font-size:11px;font-weight:700;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.25);">${badgeText}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        L.marker([place.latitude, place.longitude], { icon })
          .bindPopup(
            `<b>${place.name}</b><br/>${place.category.toUpperCase()} • ${place.distanceMeters}m<br/><a href="${place.directionsUrl}" target="_blank" rel="noopener">Directions</a>`
          )
          .addTo(placesLayerRef.current);
      }

      for (const zone of dangerZones) {
        const zColor = zone.category === 'safe_hub' ? '#16a34a' : '#7c3aed';
        const zBadge = zone.category === 'safe_hub' ? '✓' : '!';
        const zIcon = L.divIcon({
          className: 'danger-zone-marker',
          html: `<div style="width:24px;height:24px;border-radius:6px;background:${zColor};color:#fff;font-size:12px;font-weight:700;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.25);">${zBadge}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        L.marker([zone.latitude, zone.longitude], { icon: zIcon })
          .bindPopup(`<b>${zone.label}</b><br/>${zone.category.replace('_', ' ').toUpperCase()}<br/>${zone.note || ''}`)
          .addTo(placesLayerRef.current);
      }
    }

    // Update live movement breadcrumb polyline & safest route line
    if (mapInstanceRef.current) {
      if (pathLayerRef.current) {
        pathLayerRef.current.remove();
        pathLayerRef.current = null;
      }
      if (breadcrumbs.length >= 2) {
        pathLayerRef.current = L.polyline(
          breadcrumbs.map((b) => [b.latitude, b.longitude] as [number, number]),
          { color: '#cb4b39', weight: 3.5, opacity: 0.85, dashArray: '6, 6' }
        ).addTo(mapInstanceRef.current);
      }

      if (routeLayerRef.current) {
        routeLayerRef.current.remove();
        routeLayerRef.current = null;
      }
      if (routeCoordinates.length >= 2) {
        routeLayerRef.current = L.polyline(
          routeCoordinates.map((c) => [c.latitude, c.longitude] as [number, number]),
          { color: '#059669', weight: 4.5, opacity: 0.9 }
        ).addTo(mapInstanceRef.current);
      }
    }
  }, [latitude, longitude, accuracy, places, dangerZones, breadcrumbs, routeCoordinates]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full rounded-[16px] overflow-hidden border border-[#f3e8e6] bg-[#faf8f5]">
      <div ref={mapContainerRef} className={className} />
    </div>
  );
};
