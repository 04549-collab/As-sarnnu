import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import LoadingSpinner from '../components/LoadingSpinner';
import { useArsenicData } from '../hooks/useArsenicData';

// Fix Leaflet marker icon issue
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapMarkers({ stations, measurements, selectedStation, onSelectStation }) {
  const whoLimit = 10;
  const thaiLimit = 50;

  const getStationMeasurement = (stationId) => {
    return measurements.find(m => m.station_id === stationId);
  };

  const getMarkerColor = (arsenic) => {
    if (arsenic > thaiLimit) return '#ef4444'; // red
    if (arsenic > whoLimit) return '#f59e0b'; // orange
    return '#22c55e'; // green
  };

  return (
    <>
      {stations.map((station) => {
        const measurement = getStationMeasurement(station.id);
        const arsenic = measurement?.arsenic_concentration ?? 0;
        const color = getMarkerColor(arsenic);
        const isSelected = selectedStation?.id === station.id;

        const customIcon = L.divIcon({
          className: 'custom-station-marker',
          html: `
            <div style="
              width: 24px; 
              height: 24px; 
              border-radius: 50%; 
              background: ${color}; 
              border: 3px solid white; 
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
              ${isSelected ? 'transform: scale(1.3); z-index: 1000;' : ''}
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <span style="font-size: 10px; font-weight: bold; color: white;">${arsenic > 0 ? arsenic.toFixed(0) : '?'}</span>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        return (
          <Marker
            key={station.id}
            position={[station.latitude, station.longitude]}
            icon={customIcon}
            onClick={() => onSelectStation(station)}
          >
            <Popup>
              <div className="p-2 min-w-[200px]">
                <h3 className="font-semibold text-gray-100">{station.name}</h3>
                <p className="text-sm text-gray-400">{station.river} River</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-gray-400">อาร์เซนิก</p>
                    <p className={`font-semibold text-lg ${arsenic > thaiLimit ? 'text-red-400' : arsenic > whoLimit ? 'text-orange-400' : 'text-emerald-400'}`}>
                      {arsenic > 0 ? `${arsenic.toFixed(1)} μg/L` : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400">pH</p>
                    <p className="font-semibold">{measurement?.ph?.toFixed(1) || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">DO</p>
                    <p className="font-semibold">{measurement?.dissolved_oxygen?.toFixed(1) || 'N/A'} mg/L</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Temp</p>
                    <p className="font-semibold">{measurement?.temperature?.toFixed(1) || 'N/A'}°C</p>
                  </div>
                </div>
                <button
                  onClick={() => onSelectStation(station)}
                  className="mt-2 w-full btn-primary text-sm"
                >
                  ดูรายละเอียด
                </button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}

function MapView() {
  const { stations, measurements, loading } = useArsenicData();
  const [selectedStation, setSelectedStation] = useState(null);
  const [mapCenter, setMapCenter] = useState([13.75, 100.5]);
  const [zoom, setZoom] = useState(9);

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="relative h-[calc(100vh-200px)] min-h-[500px] rounded-xl overflow-hidden border border-gray-800 bg-gray-950">
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        onMoveend={(e) => {
          const center = e.target.getCenter();
          setMapCenter([center.lat, center.lng]);
          setZoom(e.target.getZoom());
        }}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        />
        <MapMarkers
          stations={stations}
          measurements={measurements}
          selectedStation={selectedStation}
          onSelectStation={setSelectedStation}
        />
      </MapContainer>

      {/* Legend */}
      <div className="absolute bottom-4 right-4 z-10 bg-gray-900/95 backdrop-blur rounded-lg shadow-lg p-3 border border-gray-800">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span className="text-sm text-gray-300">≤ 10 μg/L (WHO)</span>
        </div>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-3 h-3 rounded-full bg-orange-500"></div>
          <span className="text-sm text-gray-300">10 - 50 μg/L</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span className="text-sm text-gray-300">&gt; 50 μg/L (Thai Std)</span>
        </div>
      </div>

      {/* Selected Station Panel */}
      {selectedStation && (
        <div className="absolute bottom-4 left-4 z-10 bg-gray-900/95 backdrop-blur rounded-lg shadow-lg p-4 border border-gray-800 min-w-[280px] max-w-sm animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-100">{selectedStation.name}</h3>
            <button
              onClick={() => setSelectedStation(null)}
              className="text-gray-400 hover:text-gray-200"
              aria-label="Close panel"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="text-sm text-gray-400 mb-3">{selectedStation.river} River</p>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="bg-gray-800/60 rounded-lg p-3">
              <p className="text-xs text-gray-400">Lat / Lng</p>
              <p className="text-sm font-mono">{selectedStation.latitude.toFixed(4)}, {selectedStation.longitude.toFixed(4)}</p>
            </div>
            <div className="bg-gray-800/60 rounded-lg p-3">
              <p className="text-xs text-gray-400">Station ID</p>
              <p className="text-sm font-mono">{selectedStation.id}</p>
            </div>
          </div>
          <a href={`/stations/${selectedStation.id}`} className="btn-primary w-full text-center">
            ดูรายละเอียดเต็ม
          </a>
        </div>
      )}
    </div>
  );
}

export default function StationMap() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">แผนที่สถานีตรวจวัด</h1>
          <p className="text-gray-400 mt-1">ตำแหน่งและสถานะคุณภาพน้ำของสถานีตรวจวัดอาร์เซนิก</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body p-0">
          <MapView />
        </div>
      </div>

      {/* River Basin Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RiverBasinCard name="แม่น้ำเจ้าพระยา" stations={4} color="blue" />
        <RiverBasinCard name="แม่น้ำท่าจีน" stations={2} color="green" />
        <RiverBasinCard name="แม่น้ำบางปะกง" stations={1} color="purple" />
      </div>
    </div>
  );
}

function RiverBasinCard({ name, stations, color }) {
  const colorClasses = {
    blue: 'bg-blue-500/10 text-blue-300 border-blue-500/25',
    green: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    purple: 'bg-purple-500/10 text-purple-300 border-purple-500/25',
  };

  return (
    <div className={`card border ${colorClasses[color]}`}>
      <div className="card-body">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-100">{name}</h3>
            <p className="text-sm text-gray-400">{stations} สถานีตรวจวัด</p>
          </div>
          <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}