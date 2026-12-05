import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function BlogMap({ location, neighborhoodName, city, onExplore }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const lat = location?.lat || 43.6532;
  const lng = location?.lng || -79.3832;

  useEffect(() => {
    if (!mapRef.current) return;

    // Destroy existing instance if any
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Initialize Leaflet Map
    const map = L.map(mapRef.current, {
      center: [lat, lng],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: false
    });

    mapInstanceRef.current = map;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const baseUrl = isDark
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
    const refUrl = isDark
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}';

    L.tileLayer(baseUrl, { maxZoom: 16, attribution: 'Tiles &copy; Esri' }).addTo(map);
    L.tileLayer(refUrl, { maxZoom: 16 }).addTo(map);

    // Custom Brand Amethyst Marker Icon
    const customIcon = L.divIcon({
      className: 'blog-map-marker',
      html: `
        <div style="
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #B05EF1;
          border: 3px solid #ffffff;
          box-shadow: 0 2px 12px rgba(176, 94, 241, 0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          cursor: pointer;
        ">
          <span style="width:8px;height:8px;border-radius:50%;background:#ffffff;"></span>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);

    const tooltipContent = `
      <div style="
        font-family: 'Plus Jakarta Sans', sans-serif;
        padding: 6px 10px;
        color: #1d1d1f;
      ">
        <strong style="font-family: 'Outfit', sans-serif; font-size: 1rem; color: #7B2CBF;">
          ${neighborhoodName || 'Featured Enclave'}
        </strong>
        ${city ? `<div style="font-size: 0.8rem; color: #6e6e73; margin-top: 2px;">📍 ${city}, ON</div>` : ''}
      </div>
    `;

    marker.bindTooltip(tooltipContent, {
      permanent: true,
      direction: 'top',
      offset: [0, -12],
      opacity: 0.95
    });

    // Cleanup on unmount
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [lat, lng, neighborhoodName, city]);

  return (
    <div className="blog-map-card" style={{
      marginTop: '2.5rem',
      marginBottom: '2.5rem',
      borderRadius: '20px',
      overflow: 'hidden',
      border: '1px solid rgba(208, 141, 246, 0.3)',
      boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
      background: 'var(--color-bg-dark, #1a1528)'
    }}>
      <div style={{
        padding: '1rem 1.5rem',
        background: 'linear-gradient(135deg, rgba(208,141,246,0.15) 0%, rgba(123,44,191,0.25) 100%)',
        borderBottom: '1px solid rgba(208, 141, 246, 0.2)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '1.3rem' }}>🗺️</span>
          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-accent, #D08DF6)', fontWeight: 600 }}>
              Location & Boundaries
            </div>
            <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.1rem', color: '#ffffff' }}>
              {neighborhoodName} {city ? `(${city})` : ''}
            </div>
          </div>
        </div>

        {onExplore && (
          <button
            onClick={onExplore}
            className="btn-luxury"
            style={{
              padding: '0.4rem 1rem',
              fontSize: '0.85rem',
              borderRadius: '20px',
              cursor: 'pointer'
            }}
          >
            Explore Area Data &rarr;
          </button>
        )}
      </div>

      <div
        ref={mapRef}
        style={{
          width: '100%',
          height: '320px',
          zIndex: 1
        }}
      />
    </div>
  );
}
