import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export const MapComponent = ({
  center = [13.0418, 80.2341], // Default T. Nagar, Chennai
  zoom = 14,
  points = [],
  selectedPoint = null,
  interactive = false,
  draggable = true,
  accuracy = null,
  onLocationSelect = null,
  height = '350px',
  className = '',
}) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersGroupRef = useRef(null);
  const selectionMarkerRef = useRef(null);
  const accuracyCircleRef = useRef(null);
  const isUpdatingViewRef = useRef(false);

  // Initialize Map Once
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const initialCenter = selectedPoint && selectedPoint.latitude && selectedPoint.longitude
      ? [selectedPoint.latitude, selectedPoint.longitude]
      : center;

    const map = L.map(mapRef.current, {
      center: initialCenter,
      zoom: zoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, ODbL 1.0',
      maxZoom: 19,
    }).addTo(map);

    markersGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Handle interactive map clicks to place/move the selection pin
    if (interactive && onLocationSelect) {
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        updateSelectionMarker(lat, lng, true);
        onLocationSelect(lat, lng);
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Helper to place or update the active draggable selection marker
  const updateSelectionMarker = (lat, lng, panTo = false) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const pinIcon = L.divIcon({
      className: 'custom-selection-pin',
      html: `
        <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: grab;">
          <div style="background: linear-gradient(135deg, #0d9488, #0f766e); width: 30px; height: 30px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 2.5px solid white; box-shadow: 0 4px 12px rgba(13,148,136,0.45); display: flex; align-items: center; justify-content: center;">
            <div style="width: 8px; height: 8px; background: white; border-radius: 50%; transform: rotate(45deg);"></div>
          </div>
          <div style="width: 8px; height: 4px; background: rgba(0,0,0,0.25); border-radius: 50%; margin-top: 1px; filter: blur(0.5px);"></div>
        </div>
      `,
      iconSize: [30, 36],
      iconAnchor: [15, 34],
    });

    if (selectionMarkerRef.current) {
      selectionMarkerRef.current.setLatLng([lat, lng]);
    } else {
      const marker = L.marker([lat, lng], {
        icon: pinIcon,
        draggable: interactive && draggable,
        zIndexOffset: 1000,
      }).addTo(map);

      // Tooltip explaining drag-to-refine
      if (interactive) {
        marker.bindTooltip('📍 Defect Location (Drag to refine)', {
          permanent: false,
          direction: 'top',
          offset: [0, -28],
        });
      }

      if (interactive && draggable && onLocationSelect) {
        marker.on('dragend', (e) => {
          const newLatLng = e.target.getLatLng();
          onLocationSelect(newLatLng.lat, newLatLng.lng);
        });
      }

      selectionMarkerRef.current = marker;
    }

    if (panTo && !isUpdatingViewRef.current) {
      map.panTo([lat, lng], { animate: true, duration: 0.5 });
    }
  };

  // Sync selectedPoint changes from props (e.g. from Geolocation API or search)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (selectedPoint && selectedPoint.latitude && selectedPoint.longitude) {
      const { latitude, longitude } = selectedPoint;
      updateSelectionMarker(latitude, longitude, true);

      // Draw or update GPS accuracy radius circle if provided
      if (accuracy && accuracy > 0) {
        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.setLatLng([latitude, longitude]);
          accuracyCircleRef.current.setRadius(accuracy);
        } else {
          accuracyCircleRef.current = L.circle([latitude, longitude], {
            radius: accuracy,
            color: '#0d9488',
            fillColor: '#14b8a6',
            fillOpacity: 0.12,
            weight: 1.5,
            dashArray: '4, 4',
          }).addTo(map);
        }
      } else if (accuracyCircleRef.current) {
        map.removeLayer(accuracyCircleRef.current);
        accuracyCircleRef.current = null;
      }

      map.setView([latitude, longitude], Math.max(map.getZoom(), 15), { animate: true });
    }
  }, [selectedPoint, accuracy]);

  // Render nearby defect points / master complaints
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = markersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (points && points.length > 0) {
      points.forEach((p) => {
        if (!p.latitude || !p.longitude) return;

        const isCrit = p.priority === 'critical' || p.priority_level === 'critical';
        const isHigh = p.priority === 'high' || p.priority_level === 'high';
        const color = isCrit ? '#ef4444' : isHigh ? '#f97316' : '#0284c7';

        const customIcon = L.divIcon({
          className: 'custom-nearby-icon',
          html: `
            <div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 2.5px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-size: 10px; font-weight: 800;">
              ${p.reports_count || p.total_reports_count || 1}
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const marker = L.marker([p.latitude, p.longitude], { icon: customIcon });

        const popupHtml = `
          <div style="font-family: inherit; font-size: 12px; max-width: 210px; padding: 2px;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px;">
              <span style="font-family: monospace; font-weight: 700; color: #0f172a; font-size: 11px;">
                #${p.master_code || p.complaint_code || 'ISSUE'}
              </span>
              <span style="background: ${color}20; color: ${color}; padding: 1px 5px; border-radius: 4px; font-size: 9px; font-weight: 700; text-transform: uppercase;">
                ${p.priority_level || p.priority || 'ACTIVE'}
              </span>
            </div>
            <div style="font-weight: 600; color: #1e293b; font-size: 11px; margin-bottom: 2px; line-height: 1.3;">
              ${p.title || ''}
            </div>
            <div style="color: #64748b; font-size: 10px; margin-bottom: 4px;">
              ${p.address || (p.distance_meters ? `${p.distance_meters}m away` : '')}
            </div>
            <div style="border-top: 1px solid #f1f5f9; padding-top: 3px; font-size: 10px; color: #0d9488; font-weight: 600;">
              ${p.unique_citizens_count || 1} citizen(s) confirmed
            </div>
          </div>
        `;

        marker.bindPopup(popupHtml);
        group.addLayer(marker);
      });
    }
  }, [points]);

  return (
    <div
      ref={mapRef}
      style={{ height, width: '100%', borderRadius: '0.875rem', zIndex: 10 }}
      className={`border border-slate-200 overflow-hidden shadow-2xs relative ${className}`}
    />
  );
};
