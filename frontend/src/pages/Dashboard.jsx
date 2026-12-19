import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useArsenicData } from '../hooks/useArsenicData';
import StatCard from '../components/StatCard';
import StationStatusCard from '../components/StationStatusCard';
import LatestMeasurementsTable from '../components/LatestMeasurementsTable';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const { 
    stations, 
    latestMeasurements, 
    summaryStats,
    loading,
    error 
  } = useArsenicData();

  if (loading) return <LoadingSpinner fullScreen />;
  if (error) return <div className="text-center text-red-400 p-8">เกิดข้อผิดพลาด: {error}</div>;

  const whoLimit = 10;
  const thaiLimit = 50;

  const exceedWHO = latestMeasurements.filter(m => m.arsenic_concentration > whoLimit).length;
  const exceedThai = latestMeasurements.filter(m => m.arsenic_concentration > thaiLimit).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">แดชบอร์ด</h1>
          <p className="text-gray-400 mt-1">ภาพรวมสถานการณ์มลพิษอาร์เซนิกในแม่น้ำกรุงเทพมหานคร</p>
        </div>
        <Link to="/measurements" className="btn-primary">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          ดูข้อมูลทั้งหมด
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="สถานีตรวจวัด"
          value={stations.length}
          icon={<StationIcon />}
          trend="+0 จากเดือนที่แล้ว"
          trendType="neutral"
          color="blue"
        />
        <StatCard
          title="เกินมาตรฐาน WHO (10 μg/L)"
          value={exceedWHO}
          total={latestMeasurements.length}
          icon={<AlertIcon />}
          trend={`${((exceedWHO / latestMeasurements.length) * 100).toFixed(1)}% ของข้อมูลล่าสุด`}
          trendType="danger"
          color="red"
        />
        <StatCard
          title="เกินมาตรฐานไทย (50 μg/L)"
          value={exceedThai}
          total={latestMeasurements.length}
          icon={<DangerIcon />}
          trend={`${((exceedThai / latestMeasurements.length) * 100).toFixed(1)}% ของข้อมูลล่าสุด`}
          trendType="danger"
          color="orange"
        />
        <StatCard
          title="ค่าเฉลี่ยอาร์เซนิก"
          value={`${summaryStats.avgArsenic?.toFixed(1) || 0} μg/L`}
          icon={<ChartIcon />}
          trend={`Min: ${summaryStats.minArsenic?.toFixed(1) || 0} | Max: ${summaryStats.maxArsenic?.toFixed(1) || 0}`}
          trendType="neutral"
          color="green"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Station Status */}
        <div className="lg:col-span-2">
          <StationStatusCard stations={stations} measurements={latestMeasurements} />
        </div>

        {/* Latest Measurements */}
        <div className="lg:col-span-1">
          <LatestMeasurementsTable measurements={latestMeasurements.slice(0, 10)} />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/map" className="card hover:shadow-md transition-shadow group">
          <div className="card-body">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-blue-500/15 rounded-lg flex items-center justify-center group-hover:bg-blue-500/25 transition-colors">
                <MapIcon className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-100">แผนที่สถานี</h3>
                <p className="text-sm text-gray-400 mt-1">ดูตำแหน่งและสถานะสถานีตรวจวัดทั้งหมด</p>
              </div>
            </div>
          </div>
        </Link>

        <Link to="/predictions" className="card hover:shadow-md transition-shadow group">
          <div className="card-body">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-purple-500/15 rounded-lg flex items-center justify-center group-hover:bg-purple-500/25 transition-colors">
                <BrainIcon className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-100">การทำนายระดับอาร์เซนิก</h3>
                <p className="text-sm text-gray-400 mt-1">ดูการทำนายจากโมเดล Machine Learning</p>
              </div>
            </div>
          </div>
        </Link>

        <Link to="/measurements" className="card hover:shadow-md transition-shadow group">
          <div className="card-body">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-emerald-500/15 rounded-lg flex items-center justify-center group-hover:bg-emerald-500/25 transition-colors">
                <DownloadIcon className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-100">ดาวน์โหลดข้อมูล</h3>
                <p className="text-sm text-gray-400 mt-1">ส่งออกข้อมูลวัดเป็น CSV หรือ Excel</p>
              </div>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}

// Icon components
function StationIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function AlertIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  );
}

function DangerIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  );
}

function ChartIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}

function MapIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function BrainIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
  );
}

function DownloadIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  );
}