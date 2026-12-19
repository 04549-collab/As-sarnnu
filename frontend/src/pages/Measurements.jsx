import { useState, useMemo } from 'react';
import { useArsenicData } from '../hooks/useArsenicData';
import LoadingSpinner from '../components/LoadingSpinner';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function Measurements() {
  const { measurements, stations, loading } = useArsenicData();
  const [filters, setFilters] = useState({
    stationId: '',
    dateFrom: '',
    dateTo: '',
    minArsenic: '',
    maxArsenic: '',
    season: '',
  });
  const [sortConfig, setSortConfig] = useState({ key: 'measured_at', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  const filteredData = useMemo(() => {
    let data = [...measurements];

    if (filters.stationId) {
      data = data.filter(m => m.station_id === filters.stationId);
    }
    if (filters.dateFrom) {
      data = data.filter(m => new Date(m.measured_at) >= new Date(filters.dateFrom));
    }
    if (filters.dateTo) {
      data = data.filter(m => new Date(m.measured_at) <= new Date(filters.dateTo));
    }
    if (filters.minArsenic) {
      data = data.filter(m => m.arsenic_concentration >= parseFloat(filters.minArsenic));
    }
    if (filters.maxArsenic) {
      data = data.filter(m => m.arsenic_concentration <= parseFloat(filters.maxArsenic));
    }
    if (filters.season) {
      data = data.filter(m => m.season === filters.season);
    }

    // Sort
    data.sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return data;
  }, [measurements, filters, sortConfig]);

  if (loading) return <LoadingSpinner fullScreen />;

  const totalPages = Math.ceil(filteredData.length / pageSize);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleExport = () => {
    const headers = ['Station ID', 'Station Name', 'River', 'Date', 'Arsenic (μg/L)', 'pH', 'DO (mg/L)', 'Temp (°C)', 'Conductivity', 'Turbidity', 'Season'];
    const rows = filteredData.map(m => {
      const station = stations.find(s => s.id === m.station_id);
      return [
        m.station_id,
        station?.name || '',
        station?.river || '',
        format(new Date(m.measured_at), 'yyyy-MM-dd HH:mm'),
        m.arsenic_concentration.toFixed(2),
        m.ph.toFixed(2),
        m.dissolved_oxygen.toFixed(2),
        m.temperature.toFixed(1),
        m.conductivity.toFixed(1),
        m.turbidity.toFixed(1),
        m.season,
      ];
    });
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `arsenic_measurements_${format(new Date(), 'yyyyMMdd')}.csv`;
    link.click();
  };

  const getStatusBadge = (value) => {
    if (value > 50) return <span className="badge-danger">เกินมาตรฐานไทย</span>;
    if (value > 10) return <span className="badge-warning">เกิน WHO</span>;
    return <span className="badge-success">ปกติ</span>;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">ข้อมูลการวัดอาร์เซนิก</h1>
          <p className="text-gray-400 mt-1">ค้นหา กรอง และส่งออกข้อมูลการวัดคุณภาพน้ำ</p>
        </div>
        <button onClick={handleExport} className="btn-secondary">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          ส่งออก CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100">ตัวกรองข้อมูล</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label className="label">สถานี</label>
              <select
                value={filters.stationId}
                onChange={e => setFilters({...filters, stationId: e.target.value, currentPage: 1})}
                className="input"
              >
                <option value="">ทั้งหมด</option>
                {stations.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">ฤดูกาล</label>
              <select
                value={filters.season}
                onChange={e => setFilters({...filters, season: e.target.value, currentPage: 1})}
                className="input"
              >
                <option value="">ทั้งหมด</option>
                <option value="dry">ฤดูแล้ง</option>
                <option value="wet">ฤดูฝน</option>
              </select>
            </div>
            <div>
              <label className="label">วันที่เริ่มต้น</label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={e => setFilters({...filters, dateFrom: e.target.value, currentPage: 1})}
                className="input"
              />
            </div>
            <div>
              <label className="label">วันที่สิ้นสุด</label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={e => setFilters({...filters, dateTo: e.target.value, currentPage: 1})}
                className="input"
              />
            </div>
            <div>
              <label className="label">As ขั้นต่ำ (μg/L)</label>
              <input
                type="number"
                step="0.1"
                value={filters.minArsenic}
                onChange={e => setFilters({...filters, minArsenic: e.target.value, currentPage: 1})}
                className="input"
                placeholder="0"
              />
            </div>
            <div>
              <label className="label">As สูงสุด (μg/L)</label>
              <input
                type="number"
                step="0.1"
                value={filters.maxArsenic}
                onChange={e => setFilters({...filters, maxArsenic: e.target.value, currentPage: 1})}
                className="input"
                placeholder="100"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setFilters({
                stationId: '', dateFrom: '', dateTo: '', minArsenic: '', maxArsenic: '', season: ''
              })}
              className="btn-secondary text-sm"
            >
              ล้างตัวกรอง
            </button>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="card">
        <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-100">ผลการค้นหา</h3>
            <p className="text-sm text-gray-400">พบ {filteredData.length} รายการ</p>
          </div>
        </div>
        <div className="card-body p-0">
          {filteredData.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              <svg className="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p>ไม่พบข้อมูลที่ตรงกับเงื่อนไข</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800/60">
                  <tr>
                    {[
                      { key: 'measured_at', label: 'วันเวลา' },
                      { key: 'station_id', label: 'สถานี' },
                      { key: 'arsenic_concentration', label: 'As (μg/L)' },
                      { key: 'ph', label: 'pH' },
                      { key: 'dissolved_oxygen', label: 'DO (mg/L)' },
                      { key: 'temperature', label: 'Temp (°C)' },
                      { key: 'conductivity', label: 'Conductivity' },
                      { key: 'turbidity', label: 'Turbidity' },
                      { key: 'season', label: 'ฤดูกาล' },
                    ].map(col => (
                      <th
                        key={col.key}
                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-800"
                        onClick={() => handleSort(col.key)}
                      >
                        <div className="flex items-center gap-1">
                          {col.label}
                          {sortConfig.key === col.key && (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sortConfig.direction === 'asc' ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'} />
                            </svg>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {paginatedData.map((m, i) => {
                    const station = stations.find(s => s.id === m.station_id);
                    return (
                      <tr key={i} className={i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-800/30'} onClick={() => window.location.href = `/stations/${m.station_id}`} style={{cursor: 'pointer'}}>
                        <td className="px-6 py-4 text-sm text-gray-100">{format(new Date(m.measured_at), 'dd MMM yyyy HH:mm', { locale: th })}</td>
                        <td className="px-6 py-4 text-sm">
                          <span className="font-medium text-gray-100">{station?.name || m.station_id}</span>
                          <span className="text-gray-400 ml-1">({m.station_id})</span>
                        </td>
                        <td className="px-6 py-4">{getStatusBadge(m.arsenic_concentration)}</td>
                        <td className="px-6 py-4 text-sm text-gray-100">{m.ph.toFixed(1)}</td>
                        <td className="px-6 py-4 text-sm text-gray-100">{m.dissolved_oxygen.toFixed(1)}</td>
                        <td className="px-6 py-4 text-sm text-gray-100">{m.temperature.toFixed(1)}</td>
                        <td className="px-6 py-4 text-sm text-gray-100">{m.conductivity.toFixed(0)}</td>
                        <td className="px-6 py-4 text-sm text-gray-100">{m.turbidity.toFixed(1)}</td>
                        <td className="px-6 py-4">
                          <span className={`badge ${m.season === 'dry' ? 'badge-warning' : 'badge-info'}`}>
                            {m.season === 'dry' ? 'ฤดูแล้ง' : 'ฤดูฝน'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-800 flex items-center justify-between">
            <p className="text-sm text-gray-400">
              หน้า {currentPage} จาก {totalPages} ({filteredData.length} รายการ)
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="btn-secondary text-sm"
              >
                ก่อนหน้า
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="btn-secondary text-sm"
              >
                ถัดไป
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}