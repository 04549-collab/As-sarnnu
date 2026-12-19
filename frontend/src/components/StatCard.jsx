import React from 'react';

const COLOR_STYLES = {
  blue: { bg: 'bg-blue-500/15', icon: 'text-blue-400' },
  red: { bg: 'bg-red-500/15', icon: 'text-red-400' },
  orange: { bg: 'bg-orange-500/15', icon: 'text-orange-400' },
  green: { bg: 'bg-emerald-500/15', icon: 'text-emerald-400' },
  purple: { bg: 'bg-purple-500/15', icon: 'text-purple-400' },
  gray: { bg: 'bg-gray-500/15', icon: 'text-gray-400' },
};

const TREND_STYLES = {
  neutral: 'text-gray-400',
  danger: 'text-red-400',
  success: 'text-emerald-400',
  warning: 'text-orange-400',
};

export default function StatCard({
  title,
  value,
  total,
  icon,
  trend,
  trendType = 'neutral',
  color = 'blue',
}) {
  const styles = COLOR_STYLES[color] || COLOR_STYLES.blue;

  return (
    <div className="card">
      <div className="card-body">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-gray-400">{title}</p>
            <p className="text-2xl font-bold text-gray-100 mt-1">
              {value}
              {total != null && (
                <span className="text-base font-medium text-gray-500"> / {total}</span>
              )}
            </p>
            {trend && (
              <p className={`text-xs mt-1 ${TREND_STYLES[trendType] || TREND_STYLES.neutral}`}>
                {trend}
              </p>
            )}
          </div>
          {icon && (
            <div
              className={`w-12 h-12 shrink-0 rounded-lg flex items-center justify-center ${styles.bg} ${styles.icon}`}
            >
              {React.isValidElement(icon)
                ? React.cloneElement(icon, { className: 'w-6 h-6' })
                : icon}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
