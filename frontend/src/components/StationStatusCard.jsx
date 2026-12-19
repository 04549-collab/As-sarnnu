import { Link } from 'react-router-dom';

const getStatus = (value) => {
  if (value == null) {
    return { label: 'ไม่มีข้อมูล', badge: 'badge-info', dot: 'bg-gray-500' };
  }
  if (value > 50) {
    return { label: 'เกินมาตรฐานไทย', badge: 'badge-danger', dot: 'bg-red-500' };
  }
  if (value > 10) {
    return { label: 'เกินมาตรฐาน WHO', badge: 'badge-warning', dot: 'bg-orange-500' };
  }
  return { label: 'ปกติ', badge: 'badge-success', dot: 'bg-emerald-500' };
};

export default function StationStatusCard({ stations = [], measurements = [] }) {
  const latestByStation = measurements.reduce((acc, m) => {
    const id = m.station_id || m.station?.id || m.station;
    const existing = acc[id];
    if (!existing || new Date(m.measured_at) > new Date(existing.measured_at)) {
      acc[id] = m;
    }
    return acc;
  }, {});

  return (
    <div className="card h-full">
      <div className="card-header flex items-center justify-between">
        <h3 className="font-semibold text-gray-100">สถานะสถานีตรวจวัด</h3>
        <span className="text-sm text-gray-400">{stations.length} สถานี</span>
      </div>
      <div className="card-body p-0">
        {stations.length === 0 ? (
          <div className="p-8 text-center text-gray-400">ไม่มีข้อมูลสถานี</div>
        ) : (
          <ul className="divide-y divide-gray-800">
            {stations.map((station) => {
              const latest = latestByStation[station.id];
              const value = latest?.arsenic_concentration;
              const status = getStatus(value);
              return (
                <li key={station.id}>
                  <Link
                    to={`/stations/${station.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-gray-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${status.dot}`} />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-100 truncate">{station.name}</p>
                        <p className="text-sm text-gray-400 truncate">
                          {station.river} • {station.id}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-medium text-gray-100">
                        {value != null ? `${value.toFixed(1)} μg/L` : 'N/A'}
                      </span>
                      <span className={status.badge}>{status.label}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
