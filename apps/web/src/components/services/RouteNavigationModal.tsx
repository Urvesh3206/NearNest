"use client";

import React, { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { X, Navigation, Phone, MapPin, Clock, ExternalLink, Loader2 } from 'lucide-react';
import { ServiceBookingRecord } from '@/actions/bookingActions';
import { getBrowserLiveCoordinates, searchWorldwidePlaces, calculateHaversineDistanceKm } from '@/lib/geo';

interface RouteNavigationModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ServiceBookingRecord | null;
}

export function RouteNavigationModal({ isOpen, onClose, order }: RouteNavigationModalProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  const [isLoadingRoute, setIsLoadingRoute] = useState(true);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
  const [routeDurationMin, setRouteDurationMin] = useState<number | null>(null);
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!isOpen || !order) return;

    let isMounted = true;
    setIsLoadingRoute(true);
    setRouteDistanceKm(null);
    setRouteDurationMin(null);

    async function buildRouteMap() {
      if (!order) return;

      // 1. Get Service Provider's current live GPS coordinates
      let provLat = 18.6220;
      let provLng = 73.8240;
      try {
        const coords = await getBrowserLiveCoordinates();
        provLat = coords.lat;
        provLng = coords.lng;
      } catch {
        // Fallback to Pune center if GPS blocked
      }

      // 2. Resolve Resident's destination coordinates
      let resLat = order.residentLat;
      let resLng = order.residentLng;
      if (typeof resLat !== 'number' || typeof resLng !== 'number') {
        try {
          const places = await searchWorldwidePlaces(order.residentFlat);
          if (places.length > 0) {
            resLat = places[0].lat;
            resLng = places[0].lng;
          }
        } catch {
          // Ignore geocode error
        }
      }
      if (typeof resLat !== 'number' || typeof resLng !== 'number') {
        resLat = provLat + 0.012;
        resLng = provLng + 0.012;
      }

      if (!isMounted) return;
      setOriginCoords({ lat: provLat, lng: provLng });
      setDestCoords({ lat: resLat, lng: resLng });

      // 3. Fetch real road route geometry from OSRM
      let routeCoords: [number, number][] = [
        [provLat, provLng],
        [resLat, resLng],
      ];
      let usedRoadRoute = false;

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${provLng},${provLat};${resLng},${resLat}?overview=full&geometries=geojson`;
        const osrmRes = await fetch(osrmUrl, { signal: controller.signal });
        clearTimeout(timer);

        if (osrmRes.ok) {
          const osrmData = await osrmRes.json();
          const route = osrmData?.routes?.[0];
          if (route?.geometry?.coordinates?.length > 1) {
            routeCoords = route.geometry.coordinates.map(
              ([lng, lat]: [number, number]) => [lat, lng] as [number, number]
            );
            setRouteDistanceKm(Number((route.distance / 1000).toFixed(2)));
            setRouteDurationMin(Math.max(1, Math.round(route.duration / 60)));
            usedRoadRoute = true;
          }
        }
      } catch {
        // Fallback to direct line below
      }

      if (!usedRoadRoute && isMounted) {
        const straightKm = calculateHaversineDistanceKm(provLat, provLng, resLat, resLng);
        setRouteDistanceKm(straightKm);
        setRouteDurationMin(Math.max(2, Math.round(straightKm * 3)));
      }

      // 4. Render Leaflet map with markers & route polyline
      const L = await import('leaflet');
      if (!isMounted || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [(provLat + resLat) / 2, (provLng + resLng) / 2],
        zoom: 14,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      // Provider live pin
      const providerIcon = L.divIcon({
        className: 'custom-provider-pin',
        html: `<div style="background:#2563eb;color:white;padding:4px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.3);">🛠️ You</div>`,
        iconSize: [60, 26],
        iconAnchor: [30, 13],
      });
      L.marker([provLat, provLng], { icon: providerIcon })
        .addTo(map)
        .bindPopup('<b>Your Current Location</b>');

      // Resident destination pin
      const residentIcon = L.divIcon({
        className: 'custom-resident-pin',
        html: `<div style="background:#059669;color:white;padding:4px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.3);">🏡 Resident</div>`,
        iconSize: [84, 26],
        iconAnchor: [42, 13],
      });
      L.marker([resLat, resLng], { icon: residentIcon })
        .addTo(map)
        .bindPopup(`<b>${order.residentName}</b><br/>${order.residentFlat}`)
        .openPopup();

      // Route polyline
      const polyline = L.polyline(routeCoords, {
        color: '#059669',
        weight: 5,
        opacity: 0.9,
        dashArray: usedRoadRoute ? undefined : '8 6',
      }).addTo(map);

      map.fitBounds(polyline.getBounds(), { padding: [45, 45] });
      mapInstanceRef.current = map;
      setIsLoadingRoute(false);
    }

    buildRouteMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const googleMapsUrl =
    destCoords
      ? `https://www.google.com/maps/dir/?api=1&origin=${originCoords?.lat || ''},${originCoords?.lng || ''}&destination=${destCoords.lat},${destCoords.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.residentFlat)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border-hairline rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-border-hairline bg-surface-subtle flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <Navigation className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-text-primary truncate">
                Route to {order.residentName}
              </h3>
              <p className="text-xs text-text-secondary truncate flex items-center gap-1">
                <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                <span>{order.residentFlat}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-text-tertiary hover:text-text-primary hover:bg-surface transition-colors"
            aria-label="Close navigation map"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Route Summary Bar */}
        <div className="px-5 py-3 bg-emerald-500/5 border-b border-border-hairline flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <Navigation className="w-3.5 h-3.5" />
              {routeDistanceKm !== null ? `${routeDistanceKm} km away` : 'Calculating distance...'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-text-secondary">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              {routeDurationMin !== null ? `~${routeDurationMin} min travel` : 'Estimating ETA...'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {order.residentPhone && (
              <a
                href={`tel:${order.residentPhone}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
              >
                <Phone className="w-3 h-3" /> Call Resident
              </a>
            )}
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface border border-border-hairline hover:bg-surface-subtle text-text-primary font-semibold text-xs"
            >
              <ExternalLink className="w-3 h-3" /> Google Maps
            </a>
          </div>
        </div>

        {/* Interactive Leaflet Route Map */}
        <div className="relative h-80 sm:h-96 w-full bg-surface-subtle">
          {isLoadingRoute && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-surface/80 gap-2 text-xs text-text-secondary">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              <span>Plotting route to resident&apos;s society...</span>
            </div>
          )}
          <div ref={mapContainerRef} className="w-full h-full z-0" />
        </div>
      </div>
    </div>
  );
}
