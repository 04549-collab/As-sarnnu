import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

const getStatus = (value) => {
  if (value == null) return { label: 'N/A', badge: 'badge-info' };
  if (value > 50) return { label: 'เกินไทย', badge: 'badge-danger' };
  if (value > 10) return { label: 'เกิน WHO', badge: 'badge-warning' };
  return { label: 'ปกติ', badge: 'badge-success' };
};

const formatDate = (value) => {
  try {
    return format(new Date(value), 'dd MMM HH:mm', { locale: th });
  } catch {
    return value;
  }
};

export default function LatestMeasurementsTable({ measurements = [] }) {
  return (
    <div className="card h-full">
      <div className="card-header flex items-center justify-between">
        <h3 className="font-semibold text-gray-100">ข้อมูลวัดล่าสุด</h3>
        <Link
          to="/measurements"
          className="text-sm font-medium text-primary-400 hover:text-primary-300"
        >
          ดูทั้งหมด
        </Link>
      </div>
      <div className="card-body p-0">
        {measurements.length === 0 ? (
          <div className="p-8 text-center text-gray-400">ไม่มีข้อมูลการวัด</div>
        ) : (
          <ul className="divide-y divide-gray-800">
            {measurements.map((m) => {
              const stationId = m.station_id || m.station?.id;
              const stationName = m.station?.name || stationId;
              const status = getStatus(m.arsenic_concentration);
              return (
                <li key={m.id ?? `${stationId}-${m.measured_at}`}>
                  <Link
                    to={`/stations/${stationId}`}
                    className="flex items-center justify-between gap-3 px-6 py-3 hover:bg-gray-800/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-100">{stationName}</p>
                      <p className="text-xs text-gray-400">
                        {formatDate(m.measured_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold text-gray-100">
                        {m.arsenic_concentration != null
                          ? `${Number(m.arsenic_concentration).toFixed(1)}`
                          : 'N/A'}
                      </span>
                      <span className="text-xs text-gray-500">μg/L</span>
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
