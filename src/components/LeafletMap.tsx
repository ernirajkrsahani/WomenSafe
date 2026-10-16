import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LeafletMapProps {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  className?: string;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  latitude,
  longitude,
  accuracy,
  className = 'h-72 w-full',
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (latitude === null || longitude === null) return;

    // Default icon styling fix for Leaflet bundler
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
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker([latitude, longitude], { icon: customIcon })
        .addTo(map)
        .bindPopup(`<b>Your Detected Position</b><br/>Accuracy: ~${accuracy ? Math.round(accuracy) : 'unknown'}m`)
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

      mapInstanceRef.current = map;
    } else {
      // Update existing map
      const map = mapInstanceRef.current;
      map.setView([latitude, longitude], 15);

      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
        markerRef.current.setPopupContent(`<b>Your Detected Position</b><br/>Accuracy: ~${accuracy ? Math.round(accuracy) : 'unknown'}m`);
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

    return () => {
      // Keep map reference or destroy when component completely unmounts
    };
  }, [latitude, longitude, accuracy]);

  // Cleanup on final unmount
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
