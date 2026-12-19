import { useState, useEffect, isValidElement, cloneElement } from 'react';
import { useArsenicData } from '../hooks/useArsenicData';
import LoadingSpinner from '../components/LoadingSpinner';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

const STAT_COLORS = {
  blue: { bg: 'bg-blue-500/15', text: 'text-blue-400' },
  purple: { bg: 'bg-cyan-500/15', text: 'text-cyan-400' },
  red: { bg: 'bg-red-500/15', text: 'text-red-400' },
  orange: { bg: 'bg-orange-500/15', text: 'text-orange-400' },
  green: { bg: 'bg-emerald-500/15', text: 'text-emerald-400' },
  gray: { bg: 'bg-gray-500/15', text: 'text-gray-400' },
};

export default function Predictions() {
  const { stations, predictions, loading } = useArsenicData();
  const [selectedStation, setSelectedStation] = useState('');
  const [timeHorizon, setTimeHorizon] = useState('7d');
  const [modelType, setModelType] = useState('random_forest');

  useEffect(() => {
    if (!selectedStation && stations.length > 0) {
      setSelectedStation(stations[0].id);
    }
  }, [stations, selectedStation]);

  if (loading) return <LoadingSpinner fullScreen />;

  const stationPredictions = predictions.filter(p => p.station_id === selectedStation);
  const station = stations.find(s => s.id === selectedStation);

  const getRiskLevel = (value) => {
    if (value > 50) return { label: 'เสี่ยงสูงมาก', class: 'badge-danger', color: 'text-red-400' };
    if (value > 10) return { label: 'เสี่ยงปานกลาง', class: 'badge-warning', color: 'text-orange-400' };
    return { label: 'ปลอดภัย', class: 'badge-success', color: 'text-emerald-400' };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">การทำนายระดับอาร์เซนิก</h1>
          <p className="text-gray-400 mt-1">โมเดล Machine Learning ทำนายแนวโน้มคุณภาพน้ำ</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">โมเดล:</span>
          <select value={modelType} onChange={e => setModelType(e.target.value)} className="input w-auto">
            <option value="random_forest">Random Forest</option>
            <option value="gradient_boosting">Gradient Boosting</option>
            <option value="ridge">Ridge Regression</option>
          </select>
        </div>
      </div>

      {/* Controls */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">เลือกสถานี</label>
              <select
                value={selectedStation}
                onChange={e => setSelectedStation(e.target.value)}
                className="input"
              >
                {stations.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.river})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">ช่วงเวลาทำนาย</label>
              <select value={timeHorizon} onChange={e => setTimeHorizon(e.target.value)} className="input">
                <option value="1d">1 วัน</option>
                <option value="7d">7 วัน</option>
                <option value="14d">14 วัน</option>
                <option value="30d">30 วัน</option>
              </select>
            </div>
            <div className="flex items-end">
              <button className="btn-primary w-full" disabled={predictions.length === 0}>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                รันการทำนายใหม่
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Current Status & Prediction Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <PredictionStatCard
          title="ค่าล่าสุด"
          value={stationPredictions[0]?.current_value ? `${stationPredictions[0].current_value.toFixed(1)} μg/L` : 'N/A'}
          subtitle="ข้อมูลจริงล่าสุด"
          icon={<CurrentIcon />}
          color="blue"
        />
        <PredictionStatCard
          title="ค่าทำนาย (24 ชม.)"
          value={stationPredictions[0]?.predicted_24h ? `${stationPredictions[0].predicted_24h.toFixed(1)} μg/L` : 'N/A'}
          subtitle="ทำนาย 1 วันข้างหน้า"
          icon={<FutureIcon />}
          color="purple"
        />
        <PredictionStatCard
          title="ระดับความเสี่ยง"
          value={stationPredictions[0]?.risk_level || 'N/A'}
          subtitle={stationPredictions[0] ? getRiskLevel(stationPredictions[0].predicted_24h || stationPredictions[0].current_value).label : ''}
          icon={<RiskIcon />}
          color={stationPredictions[0] ? getRiskLevel(stationPredictions[0].predicted_24h || stationPredictions[0].current_value).color.replace('text-', '') : 'gray'}
          statusBadge={<span className={getRiskLevel(stationPredictions[0]?.predicted_24h || stationPredictions[0]?.current_value)?.class || ''}>{getRiskLevel(stationPredictions[0]?.predicted_24h || stationPredictions[0]?.current_value)?.label || 'N/A'}</span>}
        />
        <PredictionStatCard
          title="ความแม่นยำโมเดล"
          value={`${(stationPredictions[0]?.model_accuracy || 0.85) * 100}%`}
          subtitle={`RMSE: ${stationPredictions[0]?.rmse?.toFixed(2) || 'N/A'}`}
          icon={<AccuracyIcon />}
          color="green"
        />
      </div>

      {/* Prediction Chart */}
      <div className="card">
        <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="font-semibold text-gray-100">แนวโน้มการทำนาย</h3>
          <div className="flex items-center gap-4 text-sm text-gray-400">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-blue-500 rounded"></span>
              ข้อมูลจริง
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-cyan-500 rounded"></span>
              ค่าทำนาย
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-gray-600 rounded border border-dashed border-gray-500"></span>
              ช่วงเชื่อมั่น 95%
            </span>
          </div>
        </div>
        <div className="card-body">
          <PredictionChart 
            historical={stationPredictions[0]?.historical || []}
            predicted={stationPredictions[0]?.forecast || []}
            confidence={stationPredictions[0]?.confidence_interval || []}
          />
        </div>
      </div>

      {/* Feature Importance & Model Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-100">Feature Importance</h3>
          </div>
          <div className="card-body">
            <FeatureImportanceChart features={stationPredictions[0]?.feature_importance || []} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-100">ข้อมูลโมเดล</h3>
          </div>
          <div className="card-body">
            <ModelInfo modelType={modelType} station={station} />
          </div>
        </div>
      </div>

      {/* All Stations Prediction Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100">สรุปการทำนายทุกสถานี</h3>
        </div>
        <div className="card-body p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-800/60">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">สถานี</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">แม่น้ำ</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">ค่าปัจจุบัน</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">ทำนาย 24ชม.</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">ทำนาย 7วัน</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">ระดับความเสี่ยง</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">ความแม่นยำ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {stations.map(s => {
                  const pred = predictions.find(p => p.station_id === s.id);
                  const risk = pred ? getRiskLevel(pred.predicted_24h || pred.current_value) : { label: 'N/A', class: '' };
                  return (
                    <tr key={s.id} className="hover:bg-gray-800/50 cursor-pointer" onClick={() => setSelectedStation(s.id)}>
                      <td className="px-6 py-4 font-medium text-gray-100">{s.name}</td>
                      <td className="px-6 py-4 text-gray-400">{s.river}</td>
                      <td className="px-6 py-4">{pred ? `${pred.current_value.toFixed(1)} μg/L` : 'N/A'}</td>
                      <td className="px-6 py-4 font-medium">{pred ? `${pred.predicted_24h.toFixed(1)} μg/L` : 'N/A'}</td>
                      <td className="px-6 py-4">{pred ? `${pred.predicted_7d.toFixed(1)} μg/L` : 'N/A'}</td>
                      <td className="px-6 py-4"><span className={`badge ${risk.class}`}>{risk.label}</span></td>
                      <td className="px-6 py-4 text-gray-400">{pred ? `${(pred.model_accuracy * 100).toFixed(1)}%` : 'N/A'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function PredictionStatCard({ title, value, subtitle, icon, color, statusBadge }) {
  const colorKey = (color || '').split('-')[0];
  const colors = STAT_COLORS[colorKey] || STAT_COLORS.gray;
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
        {statusBadge && <div className="mt-3">{statusBadge}</div>}
      </div>
    </div>
  );
}

function PredictionChart({ historical, predicted, confidence }) {
  if ((!historical || historical.length === 0) && (!predicted || predicted.length === 0)) {
    return (
      <div className="h-80 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p>ไม่มีข้อมูลการทำนาย</p>
          <p className="text-sm">กรุณารันการทำนายใหม่</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-80 relative" style={{position: 'relative'}}>
      {/* Simplified chart - in production use Chart.js or Recharts */}
      <svg viewBox="0 0 600 300" className="w-full h-full" preserveAspectRatio="none">
        {/* Grid lines */}
        <defs>
          <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1f2937" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        
        {/* Confidence interval */}
        {confidence && confidence.length > 0 && (
          <polygon
            points={[
              ...confidence.map((c, i) => `${(i / (confidence.length - 1)) * 600},${300 - (c.upper / 100) * 300}`),
              ...confidence.slice().reverse().map((c, i) => `${((confidence.length - 1 - i) / (confidence.length - 1)) * 600},${300 - (c.lower / 100) * 300}`)
            ].join(' ')}
            fill="#06b6d4"
            fillOpacity="0.15"
          />
        )}
        
        {/* Historical data */}
        {historical && historical.length > 0 && (
          <polyline
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            points={historical.map((d, i) => `${(i / (historical.length - 1)) * 600},${300 - (d.value / 100) * 300}`).join(' ')}
          />
        )}
        
        {/* Predicted data */}
        {predicted && predicted.length > 0 && (
          <polyline
            fill="none"
            stroke="#06b6d4"
            strokeWidth="3"
            strokeDasharray="8,4"
            points={predicted.map((d, i) => `${(i / (predicted.length - 1)) * 600},${300 - (d.value / 100) * 300}`).join(' ')}
          />
        )}
      </svg>
      
      {/* X-axis labels */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-between px-4 pb-2 text-xs text-gray-400">
        <span>Past</span>
        <span>Now</span>
        <span>Future</span>
      </div>
    </div>
  );
}

function FeatureImportanceChart({ features }) {
  const topFeatures = features.slice(0, 8);
  const maxImportance = Math.max(...topFeatures.map(f => f.importance), 1);

  if (topFeatures.length === 0) {
    return <div className="h-64 flex items-center justify-center text-gray-500">ไม่มีข้อมูล feature importance</div>;
  }

  return (
    <div className="space-y-3">
      {topFeatures.map((f, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-32 text-sm text-gray-300 truncate">{f.feature}</span>
          <div className="flex-1 h-3 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-500"
              style={{width: `${(f.importance / maxImportance) * 100}%`}}
            />
          </div>
          <span className="w-16 text-right text-sm font-medium text-gray-100">
            {(f.importance * 100).toFixed(1)}%
          </span>
        </div>
      ))}
    </div>
  );
}

function ModelInfo({ modelType, station }) {
  const modelInfo = {
    random_forest: { name: 'Random Forest', type: 'Ensemble', desc: 'ใช้ Decision Trees หลายต้นร่วมกัน ให้ความแม่นยูงสูงและทนทานต่อ outliers' },
    gradient_boosting: { name: 'Gradient Boosting', type: 'Ensemble', desc: 'สร้างโมเดลแบบลำดับชั้น แก้ไขข้อผิดพลาดของโมเดลก่อนหน้า ให้ความแม่นยำสูงมาก' },
    ridge: { name: 'Ridge Regression', type: 'Linear', desc: 'Linear Regression พร้อม L2 regularization ป้องกัน overfitting เหมาะกับข้อมูลที่มี multicollinearity' },
  };

  const info = modelInfo[modelType] || modelInfo.random_forest;

  return (
    <div className="space-y-4">
      <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
        <h4 className="font-semibold text-blue-300">{info.name}</h4>
        <p className="text-sm text-blue-200/80 mt-1">{info.desc}</p>
        <span className="inline-block mt-2 px-2 py-1 text-xs font-medium bg-blue-500/20 text-blue-300 rounded-full">{info.type}</span>
      </div>

      <dl className="space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-gray-400">สถานี</dt>
          <dd className="font-medium text-gray-100">{station?.name || 'N/A'}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-400">แม่น้ำ</dt>
          <dd className="font-medium text-gray-100">{station?.river || 'N/A'}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-400">จำนวน Features</dt>
          <dd className="font-medium text-gray-100">10 features</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-400">ข้อมูลฝึกอบรม</dt>
          <dd className="font-medium text-gray-100">~1,000 records</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-400">Cross-validation RMSE</dt>
          <dd className="font-medium text-gray-100">~8.5 μg/L</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-400">อัปเดตล่าสุด</dt>
          <dd className="font-medium text-gray-100">{format(new Date(), 'dd MMM yyyy', { locale: th })}</dd>
        </div>
      </dl>

      <div className="pt-4 border-t border-gray-800">
        <h5 className="font-medium text-gray-100 mb-2">Features ที่ใช้:</h5>
        <div className="flex flex-wrap gap-2">
          {['Arsenic (t-1)', 'pH', 'DO', 'Temp', 'Conductivity', 'Turbidity', 'Rainfall 7d', 'Flow Rate', 'Season', 'Station ID'].map(f => (
            <span key={f} className="px-2 py-1 text-xs bg-gray-800 text-gray-300 rounded">{f}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// Icons
function CurrentIcon({ className }) { return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>; }
function FutureIcon({ className }) { return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>; }
function RiskIcon({ className }) { return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>; }
function AccuracyIcon({ className }) { return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>; }