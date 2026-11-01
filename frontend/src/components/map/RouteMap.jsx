import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Navigation, Compass, AlertCircle } from 'lucide-react';

// Fix Leaflet marker icons in React
const pickupIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const dropIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const currentGpsIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Auto-fit bounds component
const AutoFitBounds = ({ pickup, drop, waypoints }) => {
  const map = useMap();

  useEffect(() => {
    const points = [];
    if (pickup && pickup[0] && pickup[1]) points.push(pickup);
    if (drop && drop[0] && drop[1]) points.push(drop);
    if (waypoints && waypoints.length > 0) {
      waypoints.forEach((pt) => points.push(pt));
    }

    if (points.length > 1) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else if (points.length === 1) {
      map.setView(points[0], 13);
    }
  }, [pickup, drop, waypoints, map]);

  return null;
};

const RouteMap = ({
  pickupCoords, // [lat, lng]
  dropCoords,   // [lat, lng]
  waypoints = [], // [[lat, lng], ...]
  pickupAddress = 'Pickup Location',
  dropAddress = 'Drop Location',
  onGpsAcquired,
  height = '350px',
}) => {
  const [gpsStatus, setGpsStatus] = useState(null);
  const [currentGps, setCurrentGps] = useState(null);

  // Default center: Delhi / NCR center, or pickup coords
  const defaultCenter = pickupCoords && pickupCoords[0]
    ? pickupCoords
    : [28.6139, 77.2090];

  const handleAcquireRealGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus({ error: 'Geolocation is not supported by your browser' });
      return;
    }

    setGpsStatus({ loading: true, message: 'Requesting device GPS location permission...' });

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        setCurrentGps(coords);
        setGpsStatus({
          success: true,
          message: `GPS fixed (Accuracy: ±${Math.round(pos.coords.accuracy)}m)`,
        });
        if (onGpsAcquired) {
          onGpsAcquired(coords);
        }
      },
      (err) => {
        let msg = 'Failed to retrieve GPS location';
        if (err.code === 1) msg = 'Location permission denied by user';
        else if (err.code === 2) msg = 'Location position unavailable';
        else if (err.code === 3) msg = 'GPS timeout';
        setGpsStatus({ error: msg });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const hasPickup = pickupCoords && pickupCoords[0] && pickupCoords[1];
  const hasDrop = dropCoords && dropCoords[0] && dropCoords[1];

  // Build polyline points: either detailed waypoints or straight line between pickup & drop
  const polylinePoints = waypoints && waypoints.length > 0
    ? waypoints
    : hasPickup && hasDrop
    ? [pickupCoords, dropCoords]
    : [];

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs" style={{ height }}>
      {/* Top Map Control Overlay */}
      <div className="absolute top-3 left-3 z-[1000] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleAcquireRealGps}
          className="flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-md backdrop-blur-xs border border-slate-200 hover:bg-slate-50 transition-colors"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Use Real GPS</span>
        </button>

        {gpsStatus?.loading && (
          <span className="rounded-xl bg-amber-500/90 text-white px-2.5 py-1 text-xs font-medium shadow-md">
            {gpsStatus.message}
          </span>
        )}
        {gpsStatus?.success && (
          <span className="rounded-xl bg-emerald-600/90 text-white px-2.5 py-1 text-xs font-medium shadow-md">
            {gpsStatus.message}
          </span>
        )}
        {gpsStatus?.error && (
          <span className="rounded-xl bg-rose-600/90 text-white px-2.5 py-1 text-xs font-medium shadow-md">
            {gpsStatus.error}
          </span>
        )}
      </div>

      <MapContainer
        center={defaultCenter}
        zoom={12}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Fit Bounds */}
        <AutoFitBounds pickup={hasPickup ? pickupCoords : null} drop={hasDrop ? dropCoords : null} waypoints={waypoints} />

        {/* Pickup Marker */}
        {hasPickup && (
          <Marker position={pickupCoords} icon={pickupIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-emerald-700">Pickup Location</p>
                <p className="text-slate-600 mt-0.5">{pickupAddress}</p>
                <p className="text-[10px] text-slate-400 mt-1">{pickupCoords[0].toFixed(5)}, {pickupCoords[1].toFixed(5)}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Drop Marker */}
        {hasDrop && (
          <Marker position={dropCoords} icon={dropIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-rose-700">Drop Location</p>
                <p className="text-slate-600 mt-0.5">{dropAddress}</p>
                <p className="text-[10px] text-slate-400 mt-1">{dropCoords[0].toFixed(5)}, {dropCoords[1].toFixed(5)}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Device GPS Marker */}
        {currentGps && (
          <Marker position={currentGps} icon={currentGpsIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-blue-700">Current Device Location</p>
                <p className="text-slate-600 mt-0.5">Real Device Sensor GPS</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Route Polyline */}
        {polylinePoints.length > 0 && (
          <Polyline
            positions={polylinePoints}
            pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.8 }}
          />
        )}
      </MapContainer>
    </div>
  );
};

export default RouteMap;
