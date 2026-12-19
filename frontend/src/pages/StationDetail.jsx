import { useParams, Link } from 'react-router-dom';
import { useState, isValidElement, cloneElement } from 'react';
import { useArsenicData } from '../hooks/useArsenicData';
import LoadingSpinner from '../components/LoadingSpinner';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

const METRIC_COLORS = {
  red: { bg: 'bg-red-500/15', text: 'text-red-400' },
  orange: { bg: 'bg-orange-500/15', text: 'text-orange-400' },
  blue: { bg: 'bg-blue-500/15', text: 'text-blue-400' },
  green: { bg: 'bg-emerald-500/15', text: 'text-emerald-400' },
  purple: { bg: 'bg-purple-500/15', text: 'text-purple-400' },
  gray: { bg: 'bg-gray-500/15', text: 'text-gray-400' },
};

export default function StationDetail() {
  const { id } = useParams();
  const { stations, measurements, loading } = useArsenicData();
  const [timeRange, setTimeRange] = useState('30d');

  const station = stations.find(s => s.id === id);
  const stationMeasurements = measurements
    .filter(m => m.station_id === id)
    .sort((a, b) => new Date(b.measured_at) - new Date(a.measured_at));

  if (loading) return <LoadingSpinner fullScreen />;
  if (!station) return <div className="text-center text-red-400 p-8">ไม่พบสถานี</div>;

  const filteredMeasurements = stationMeasurements.filter(m => {
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : 365;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return new Date(m.measured_at) >= cutoff;
  });

  const latest = stationMeasurements[0];
  const avgArsenic = filteredMeasurements.length > 0
    ? filteredMeasurements.reduce((sum, m) => sum + m.arsenic_concentration, 0) / filteredMeasurements.length
    : 0;

  const whoLimit = 10;
  const thaiLimit = 50;

  const getStatusColor = (value) => {
    if (value > thaiLimit) return 'text-red-400 bg-red-500/15';
    if (value > whoLimit) return 'text-orange-400 bg-orange-500/15';
    return 'text-emerald-400 bg-emerald-500/15';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/map" className="btn-secondary">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            กลับ
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-100">{station.name}</h1>
            <p className="text-gray-400">{station.river} River • Station ID: {station.id}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="input w-auto"
          >
            <option value="7d">7 วันล่าสุด</option>
            <option value="30d">30 วันล่าสุด</option>
            <option value="90d">90 วันล่าสุด</option>
            <option value="1y">1 ปีล่าสุด</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="อาร์เซนิกล่าสุด"
          value={latest ? `${latest.arsenic_concentration.toFixed(1)} μg/L` : 'N/A'}
          subtitle={`วัดเมื่อ ${latest ? format(new Date(latest.measured_at), 'dd MMM yyyy', { locale: th }) : 'N/A'}`}
          statusClass={latest ? getStatusColor(latest.arsenic_concentration) : ''}
          icon={<ArsenicIcon />}
          color="red"
        />
        <MetricCard
          title={`ค่าเฉลี่ย (${timeRange === '7d' ? '7 วัน' : timeRange === '30d' ? '30 วัน' : timeRange === '90d' ? '90 วัน' : '1 ปี'})`}
          value={`${avgArsenic.toFixed(1)} μg/L`}
          subtitle={`จาก ${filteredMeasurements.length} รายการ`}
          statusClass={getStatusColor(avgArsenic)}
          icon={<ChartIcon />}
          color="orange"
        />
        <MetricCard
          title="pH ล่าสุด"
          value={latest ? latest.ph.toFixed(1) : 'N/A'}
          subtitle="ปกติ: 6.5 - 8.5"
          statusClass={latest && (latest.ph < 6.5 || latest.ph > 8.5) ? 'text-orange-400 bg-orange-500/15' : 'text-emerald-400 bg-emerald-500/15'}
          icon={<PhIcon />}
          color="blue"
        />
        <MetricCard
          title="DO ล่าสุด"
          value={latest ? `${latest.dissolved_oxygen.toFixed(1)} mg/L` : 'N/A'}
          subtitle="ปกติ: > 4 mg/L"
          statusClass={latest && latest.dissolved_oxygen < 4 ? 'text-red-400 bg-red-500/15' : 'text-emerald-400 bg-emerald-500/15'}
          icon={<DoIcon />}
          color="green"
        />
      </div>

      {/* Charts & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Arsenic Trend Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-100">แนวโน้มอาร์เซนิก</h3>
          </div>
          <div className="card-body">
            <ArsenicTrendChart data={filteredMeasurements.reverse()} />
          </div>
        </div>

        {/* Parameter Trends */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-100">พารามิเตอร์คุณภาพน้ำ</h3>
          </div>
          <div className="card-body">
            <ParameterCharts data={filteredMeasurements.reverse()} />
          </div>
        </div>
      </div>

      {/* Latest Measurements Table */}
      <div className="card">
        <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="font-semibold text-gray-100">ข้อมูลวัดล่าสุด</h3>
          <Link to="/measurements" className="btn-secondary text-sm">
            ดูทั้งหมด
          </Link>
        </div>
        <div className="card-body p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-800/60">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">วันเวลา</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">As (μg/L)</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">pH</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">DO (mg/L)</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Temp (°C)</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Conductivity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Turbidity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {stationMeasurements.slice(0, 20).map((m, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-gray-900/40' : 'bg-gray-800/30'}>
                    <td className="px-6 py-4 text-sm text-gray-100">
                      {format(new Date(m.measured_at), 'dd MMM yyyy HH:mm', { locale: th })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-medium ${getStatusColor(m.arsenic_concentration)} px-2 py-1 rounded-full text-xs`}>
                        {m.arsenic_concentration.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-100">{m.ph.toFixed(1)}</td>
                    <td className="px-6 py-4 text-sm text-gray-100">{m.dissolved_oxygen.toFixed(1)}</td>
                    <td className="px-6 py-4 text-sm text-gray-100">{m.temperature.toFixed(1)}</td>
                    <td className="px-6 py-4 text-sm text-gray-100">{m.conductivity.toFixed(0)}</td>
                    <td className="px-6 py-4 text-sm text-gray-100">{m.turbidity.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, subtitle, statusClass, icon, color }) {
  const colors = METRIC_COLORS[color] || METRIC_COLORS.gray;
  return (
    <div className="card">
      <div className="card-body">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-400">{title}</p>
            <p className="text-2xl font-bold text-gray-100 mt-1">{value}</p>
            <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
          </div>
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colors.bg} ${colors.text}`}>
            {isValidElement(icon) ? cloneElement(icon, { className: 'w-6 h-6' }) : icon}
          </div>
        </div>
        {statusClass && (
          <span className={`inline-block mt-3 px-2 py-1 text-xs font-medium rounded-full ${statusClass}`}>
            {statusClass.includes('red') ? 'เกินมาตรฐาน' : statusClass.includes('orange') ? 'เกิน WHO' : 'ปกติ'}
          </span>
        )}
      </div>
    </div>
  );
}

function ArsenicTrendChart({ data }) {
  if (data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">ไม่มีข้อมูล</div>;
  
  return (
    <div className="h-64 relative">
      <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Simplified chart - in production use Chart.js or Recharts */}
        <polyline
          fill="none"
          stroke="#ef4444"
          strokeWidth="2"
          points={data.map((d, i) => {
            const x = (i / (data.length - 1)) * 100;
            const y = 100 - Math.min(d.arsenic_concentration / 100, 1) * 100;
            return `${x},${y}`;
          }).join(' ')}
        />
      </svg>
      <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-gray-400 px-2">
        <span>{format(new Date(data[0]?.measured_at), 'dd/MM', { locale: th })}</span>
        <span>{format(new Date(data[data.length-1]?.measured_at), 'dd/MM', { locale: th })}</span>
      </div>
    </div>
  );
}

function ParameterCharts({ data }) {
  if (data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">ไม่มีข้อมูล</div>;
  
  return (
    <div className="space-y-4">
      <MiniChart
        label="pH"
        data={data.map(d => d.ph)}
        color="#3b82f6"
        min={6.5}
        max={8.5}
      />
      <MiniChart
        label="DO (mg/L)"
        data={data.map(d => d.dissolved_oxygen)}
        color="#22c55e"
        min={4}
      />
      <MiniChart
        label="Temp (°C)"
        data={data.map(d => d.temperature)}
        color="#f59e0b"
      />
      <MiniChart
        label="Conductivity"
        data={data.map(d => d.conductivity)}
        color="#8b5cf6"
      />
    </div>
  );
}

function MiniChart({ label, data, color, min, max }) {
  const minVal = Math.min(...data);
  const maxVal = Math.max(...data);
  const range = maxVal - minVal || 1;

  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="font-medium text-gray-100">{data[data.length-1]?.toFixed(1) || 'N/A'}</span>
      </div>
      <svg viewBox="0 0 100 40" className="w-full h-20" preserveAspectRatio="none">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          points={data.map((d, i) => {
            const x = (i / (data.length - 1)) * 100;
            const y = 40 - ((d - minVal) / range) * 40;
            return `${x},${y}`;
          }).join(' ')}
        />
        {min && (
          <line
            x1="0" y1={40 - ((min - minVal) / range) * 40}
            x2="100" y2={40 - ((min - minVal) / range) * 40}
            stroke={color} strokeWidth="1" strokeDasharray="4,4" strokeOpacity="0.5"
          />
        )}
        {max && (
          <line
            x1="0" y1={40 - ((max - minVal) / range) * 40}
            x2="100" y2={40 - ((max - minVal) / range) * 40}
            stroke="#ef4444" strokeWidth="1" strokeDasharray="4,4" strokeOpacity="0.5"
          />
        )}
      </svg>
    </div>
  );
}

// Icons
function ArsenicIcon({ className }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>;
}
function ChartIcon({ className }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>;
}
function PhIcon({ className }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>;
}
function DoIcon({ className }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>;
}