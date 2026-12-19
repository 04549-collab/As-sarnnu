import { useState } from 'react';

export default function Settings() {
  const [settings, setSettings] = useState({
    apiUrl: 'http://localhost:8000/api',
    mapCenterLat: 13.75,
    mapCenterLng: 100.5,
    mapZoom: 9,
    autoRefresh: true,
    refreshInterval: 300,
    theme: 'dark',
    language: 'th',
    notifications: true,
    emailAlerts: false,
    thresholdWHO: 10,
    thresholdThai: 50,
  });

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    localStorage.setItem(`arsenic_${key}`, value);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">ตั้งค่า</h1>
        <p className="text-gray-400 mt-1">กำหนดค่าการทำงานของระบบ</p>
      </div>

      {/* API Settings */}
      <section className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 002.573-1.066c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            การเชื่อมต่อ API
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div>
            <label className="label">Backend API URL</label>
            <input
              type="url"
              value={settings.apiUrl}
              onChange={e => handleChange('apiUrl', e.target.value)}
              className="input font-mono text-sm"
              placeholder="http://localhost:8000/api"
            />
            <p className="text-xs text-gray-400 mt-1">URL ของ Django REST API</p>
          </div>
          <button className="btn-secondary" onClick={() => alert('ทดสอบการเชื่อมต่อ API...')}>
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            ทดสอบการเชื่อมต่อ
          </button>
        </div>
      </section>

      {/* Map Settings */}
      <section className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            การตั้งค่าแผนที่
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Latitude Trung tâm</label>
              <input
                type="number"
                step="0.0001"
                value={settings.mapCenterLat}
                onChange={e => handleChange('mapCenterLat', parseFloat(e.target.value))}
                className="input"
              />
            </div>
            <div>
              <label className="label">Longitude Trung tâm</label>
              <input
                type="number"
                step="0.0001"
                value={settings.mapCenterLng}
                onChange={e => handleChange('mapCenterLng', parseFloat(e.target.value))}
                className="input"
              />
            </div>
            <div>
              <label className="label">Zoom เริ่มต้น</label>
              <input
                type="number"
                min="1"
                max="18"
                value={settings.mapZoom}
                onChange={e => handleChange('mapZoom', parseInt(e.target.value))}
                className="input"
              />
            </div>
          </div>
          <button className="btn-secondary" onClick={() => {
            handleChange('mapCenterLat', 13.75);
            handleChange('mapCenterLng', 100.5);
            handleChange('mapZoom', 9);
          }}>
            รีเซ็ตเป็นค่าเริ่มต้น (กรุงเทพมหานคร)
          </button>
        </div>
      </section>

      {/* Threshold Settings */}
      <section className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            เกณฑ์มาตรฐานอาร์เซนิก
          </h3>
        </div>
        <div className="card-body space-y-4">
          <p className="text-sm text-gray-400">กำหนดค่าเกณฑ์สำหรับการแจ้งเตือนและการแสดงสีบนแผนที่</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-emerald-500/10 rounded-lg border border-emerald-500/25">
              <label className="label">มาตรฐาน WHO</label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={settings.thresholdWHO}
                  onChange={e => handleChange('thresholdWHO', parseFloat(e.target.value))}
                  className="input w-24"
                />
                <span className="text-gray-400">μg/L</span>
              </div>
              <p className="text-xs text-emerald-300 mt-1">ค่าที่เกินจะแสดงสีส้มบนแผนที่</p>
            </div>
            <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/25">
              <label className="label">มาตรฐานไทย</label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={settings.thresholdThai}
                  onChange={e => handleChange('thresholdThai', parseFloat(e.target.value))}
                  className="input w-24"
                />
                <span className="text-gray-400">μg/L</span>
              </div>
              <p className="text-xs text-red-300 mt-1">ค่าที่เกินจะแสดงสีแดงบนแผนที่</p>
            </div>
          </div>
        </div>
      </section>

      {/* Display Settings */}
      <section className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            การแสดงผล
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-100">ธีมสี</p>
              <p className="text-sm text-gray-400">เลือกธีมสีของแอปพลิเคชัน</p>
            </div>
            <select value={settings.theme} onChange={e => handleChange('theme', e.target.value)} className="input w-40">
              <option value="light">สว่าง (Light)</option>
              <option value="dark">มืด (Dark)</option>
              <option value="system">ตามระบบ (System)</option>
            </select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-100">ภาษา</p>
              <p className="text-sm text-gray-400">ภาษาของอินเตอร์เฟซ</p>
            </div>
            <select value={settings.language} onChange={e => handleChange('language', e.target.value)} className="input w-40">
              <option value="th">ไทย</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </section>

      {/* Data Refresh Settings */}
      <section className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            การอัปเดตข้อมูลอัตโนมัติ
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-100">รีเฟรชอัตโนมัติ</p>
              <p className="text-sm text-gray-400">ดึงข้อมูลใหม่จาก API เป็นระยะ</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoRefresh}
                onChange={e => handleChange('autoRefresh', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-500/40 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-500 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>
          <div>
            <label className="label">ช่วงเวลารีเฟรช (วินาที)</label>
            <input
              type="number"
              min="60"
              max="3600"
              step="60"
              value={settings.refreshInterval}
              onChange={e => handleChange('refreshInterval', parseInt(e.target.value))}
              className="input w-32"
              disabled={!settings.autoRefresh}
            />
            <p className="text-xs text-gray-400 mt-1">ขั้นต่ำ 60 วินาที สูงสุด 3600 วินาที (1 ชั่วโมง)</p>
          </div>
        </div>
      </section>

      {/* Notification Settings */}
      <section className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            การแจ้งเตือน
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-100">แจ้งเตือนในแอป</p>
              <p className="text-sm text-gray-400">แสดงการแจ้งเตือนเมื่อมีค่าผิดปกติ</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={e => handleChange('notifications', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-500/40 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-500 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-100">แจ้งเตือนทางอีเมล</p>
              <p className="text-sm text-gray-400">ส่งอีเมลเมื่อค่าอาร์เซนิกเกินมาตรฐาน</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.emailAlerts}
                onChange={e => handleChange('emailAlerts', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-500/40 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-500 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>
          {settings.emailAlerts && (
            <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/25">
              <p className="text-sm text-blue-300">ฟีเจอร์แจ้งเตือนอีเมลกำลังพัฒนา จะพร้อมใช้งานในเวอร์ชันถัดไป</p>
            </div>
          )}
        </div>
      </section>

      {/* About / Version */}
      <section className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            เกี่ยวกับระบบ
          </h3>
        </div>
        <div className="card-body">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">ชื่อโครงการ</span>
              <span className="font-medium text-gray-100">Arsenic Monitor</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">เวอร์ชัน</span>
              <span className="font-medium text-gray-100">0.1.0 (Beta)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Frontend</span>
              <span className="font-medium text-gray-100">React 18 + Vite + Tailwind CSS</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Backend</span>
              <span className="font-medium text-gray-100">Django 4.2 + DRF</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Database</span>
              <span className="font-medium text-gray-100">PostgreSQL (Supabase)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">ทีมพัฒนา</span>
              <span className="font-medium text-gray-100">As-sarnnu Team</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">ลิขสิทธิ์</span>
              <span className="font-medium text-gray-100">MIT License</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-800">
            <p className="text-xs text-gray-400 text-center">
              ข้อมูลสำหรับการศึกษา | ข้อมูลจากกรมควบคุมมลพิษ (PCD) และกรุงเทพมหานคร (BMA)
            </p>
          </div>
        </div>
      </section>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        <button className="btn-secondary">ยกเลิก</button>
        <button className="btn-primary" onClick={() => alert('บันทึกการตั้งค่าเรียบร้อยแล้ว')}>
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          บันทึกการตั้งค่า
        </button>
      </div>
    </div>
  );
}