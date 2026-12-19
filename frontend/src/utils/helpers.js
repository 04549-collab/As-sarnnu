export function formatNumber(num, decimals = 1) {
  if (num === null || num === undefined || isNaN(num)) return 'N/A';
  return Number(num).toFixed(decimals);
}

export function formatDate(date, options = {}) {
  if (!date) return 'N/A';
  const d = new Date(date);
  if (isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  });
}

export function formatDateTime(date) {
  return formatDate(date, { hour: '2-digit', minute: '2-digit' });
}

export function getArsenicStatus(value) {
  if (value === null || value === undefined) return { label: 'N/A', class: '' };
  if (value > 50) return { label: 'เกินมาตรฐานไทย', class: 'badge-danger', color: 'red' };
  if (value > 10) return { label: 'เกิน WHO', class: 'badge-warning', color: 'orange' };
  return { label: 'ปกติ', class: 'badge-success', color: 'green' };
}

export function getParameterStatus(param, value) {
  const thresholds = {
    ph: { min: 6.5, max: 8.5, unit: '' },
    dissolved_oxygen: { min: 4, max: null, unit: 'mg/L' },
    temperature: { min: null, max: 35, unit: '°C' },
    conductivity: { min: null, max: 1000, unit: 'μS/cm' },
    turbidity: { min: null, max: 50, unit: 'NTU' },
  };

  const t = thresholds[param];
  if (!t) return { label: 'N/A', class: 'badge-info' };

  if (t.min !== null && value < t.min) return { label: 'ต่ำกว่ามาตรฐาน', class: 'badge-warning' };
  if (t.max !== null && value > t.max) return { label: 'สูงกว่ามาตรฐาน', class: 'badge-warning' };
  return { label: 'ปกติ', class: 'badge-success' };
}

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

export function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function generateColor(index) {
  const colors = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308',
    '#84cc16', '#22c55e', '#10b981', '#14b8a6',
    '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
    '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  ];
  return colors[index % colors.length];
}

export function calculateStatistics(values) {
  if (!values || values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / sorted.length;
  const variance = sorted.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / sorted.length;
  return {
    count: sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean,
    median: sorted[Math.floor(sorted.length / 2)],
    stdDev: Math.sqrt(variance),
    q1: sorted[Math.floor(sorted.length * 0.25)],
    q3: sorted[Math.floor(sorted.length * 0.75)],
  };
}

export function groupBy(array, key) {
  return array.reduce((result, item) => {
    const groupKey = item[key];
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
}

export function sortBy(array, key, direction = 'asc') {
  return [...array].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}

export function uniqueBy(array, key) {
  const seen = new Set();
  return array.filter(item => {
    const k = item[key];
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}