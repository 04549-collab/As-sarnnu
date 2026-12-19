import { useState, useEffect, useCallback } from 'react';
import { arsenicApi } from '../services/api';

// Normalize DRF list responses ({ count, results }) or plain arrays into an array.
const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
};

// Measurements from DRF have a nested `station` object; expose `station_id` too.
const normalizeMeasurement = (m) => ({
  ...m,
  station_id: m.station_id || m.station?.id || m.station,
});

// Enrich a prediction with the fields the UI expects.
const normalizePrediction = (p, measurements) => {
  const stationId = p.station_id || p.station?.id || p.station;
  const stationMeasurements = (measurements || [])
    .filter((m) => m.station_id === stationId)
    .sort((a, b) => new Date(a.measured_at) - new Date(b.measured_at));

  const historical = stationMeasurements.slice(-14).map((m) => ({
    date: new Date(m.measured_at).toISOString().split('T')[0],
    value: m.arsenic_concentration,
  }));

  const currentValue =
    p.current_value ??
    stationMeasurements[stationMeasurements.length - 1]?.arsenic_concentration ??
    0;

  const forecast = [
    { date: '24h', value: p.predicted_24h ?? currentValue },
    { date: '7d', value: p.predicted_7d ?? currentValue },
    { date: '30d', value: p.predicted_30d ?? currentValue },
  ];

  return {
    ...p,
    station_id: stationId,
    historical,
    forecast,
    confidence_interval: p.confidence_interval || [],
  };
};

// Map the nested summary response onto the flat fields the dashboard uses.
const normalizeSummary = (data) => {
  if (!data) return {};
  if (data.avgArsenic !== undefined) return data;
  const stats = data.measurements?.arsenic_stats || {};
  return {
    ...data,
    avgArsenic: stats.avg,
    minArsenic: stats.min,
    maxArsenic: stats.max,
  };
};

export function useArsenicData() {
  const [stations, setStations] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [summaryStats, setSummaryStats] = useState({});
  const [latestMeasurements, setLatestMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAllData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all data in parallel
      const [stationsRes, measurementsRes, predictionsRes, statsRes] = await Promise.all([
        arsenicApi.getStations(),
        arsenicApi.getMeasurements({ limit: 500 }),
        arsenicApi.getPredictions(),
        arsenicApi.getSummaryStats(),
      ]);

      const stationList = extractList(stationsRes.data);
      const measurementList = extractList(measurementsRes.data).map(normalizeMeasurement);
      const predictionList = extractList(predictionsRes.data).map((p) =>
        normalizePrediction(p, measurementList)
      );

      setStations(stationList);
      setMeasurements(measurementList);
      setPredictions(predictionList);
      setSummaryStats(normalizeSummary(statsRes.data));

      // Get latest measurement per station
      const latest = measurementList.reduce((acc, m) => {
        const existing = acc[m.station_id];
        if (!existing || new Date(m.measured_at) > new Date(existing.measured_at)) {
          acc[m.station_id] = m;
        }
        return acc;
      }, {});

      setLatestMeasurements(Object.values(latest));
    } catch (err) {
      console.error('Failed to fetch data:', err);
      setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
      // Fallback to mock data for development
      loadMockData();
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMockData = useCallback(() => {
    // Mock data for development when API is not available
    const mockStations = [
      { id: 'CHA001', name: 'เจ้าพระยา - บางไทร', river: 'เจ้าพระยา', latitude: 14.0333, longitude: 100.4500 },
      { id: 'CHA002', name: 'เจ้าพระยา - นนทบุรี', river: 'เจ้าพระยา', latitude: 13.8667, longitude: 100.5167 },
      { id: 'CHA003', name: 'เจ้าพระยา - กรุงเทพ', river: 'เจ้าพระยา', latitude: 13.7563, longitude: 100.5018 },
      { id: 'THA001', name: 'ท่าจีน - สมุทรสาคร', river: 'ท่าจีน', latitude: 13.5475, longitude: 100.2736 },
      { id: 'BAN001', name: 'บางปะกง - ฉะเชิงเทรา', river: 'บางปะกง', latitude: 13.6904, longitude: 101.0779 },
    ];

    const mockMeasurements = [];
    const now = new Date();
    mockStations.forEach(station => {
      for (let i = 0; i < 30; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const baseAs = station.id.startsWith('CHA') ? 15 : station.id.startsWith('THA') ? 8 : 5;
        const arsenic = Math.max(0.1, baseAs + (Math.random() - 0.5) * 10);
        mockMeasurements.push({
          id: `${station.id}_${i}`,
          station_id: station.id,
          measured_at: date.toISOString(),
          arsenic_concentration: Number(arsenic.toFixed(2)),
          ph: Number((7.2 + (Math.random() - 0.5) * 1).toFixed(2)),
          dissolved_oxygen: Number((5.5 + (Math.random() - 0.5) * 2).toFixed(2)),
          temperature: Number((28 + (Math.random() - 0.5) * 4).toFixed(1)),
          conductivity: Number((300 + Math.random() * 200).toFixed(1)),
          turbidity: Number((5 + Math.random() * 20).toFixed(1)),
          season: date.getMonth() >= 10 || date.getMonth() <= 3 ? 'dry' : 'wet',
        });
      }
    });

    const mockPredictions = mockStations.map(station => ({
      station_id: station.id,
      current_value: mockMeasurements.find(m => m.station_id === station.id)?.arsenic_concentration || 10,
      predicted_24h: Number((mockMeasurements.find(m => m.station_id === station.id)?.arsenic_concentration || 10 + (Math.random() - 0.5) * 3).toFixed(1)),
      predicted_7d: Number((mockMeasurements.find(m => m.station_id === station.id)?.arsenic_concentration || 10 + (Math.random() - 0.5) * 5).toFixed(1)),
      risk_level: 'ปานกลาง',
      model_accuracy: 0.85 + Math.random() * 0.1,
      rmse: 7.5 + Math.random() * 3,
      historical: Array.from({ length: 14 }, (_, i) => ({
        date: new Date(Date.now() - (13 - i) * 86400000).toISOString().split('T')[0],
        value: Number((mockMeasurements.find(m => m.station_id === station.id)?.arsenic_concentration || 10 + (Math.random() - 0.5) * 3).toFixed(1)),
      })),
      forecast: Array.from({ length: 7 }, (_, i) => ({
        date: new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0],
        value: Number((mockMeasurements.find(m => m.station_id === station.id)?.arsenic_concentration || 10 + (Math.random() - 0.5) * 5).toFixed(1)),
      })),
      confidence_interval: Array.from({ length: 7 }, (_, i) => ({
        date: new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0],
        lower: Number((mockMeasurements.find(m => m.station_id === station.id)?.arsenic_concentration || 10 + (Math.random() - 0.5) * 5 - 3).toFixed(1)),
        upper: Number((mockMeasurements.find(m => m.station_id === station.id)?.arsenic_concentration || 10 + (Math.random() - 0.5) * 5 + 3).toFixed(1)),
      })),
      feature_importance: [
        { feature: 'arsenic_previous', importance: 0.35 },
        { feature: 'ph', importance: 0.15 },
        { feature: 'dissolved_oxygen', importance: 0.12 },
        { feature: 'temperature', importance: 0.10 },
        { feature: 'conductivity', importance: 0.08 },
        { feature: 'turbidity', importance: 0.07 },
        { feature: 'rainfall_7d', importance: 0.06 },
        { feature: 'flow_rate', importance: 0.04 },
        { feature: 'season', importance: 0.02 },
        { feature: 'station_id', importance: 0.01 },
      ],
    }));

    const mockStats = {
      avgArsenic: mockMeasurements.reduce((sum, m) => sum + m.arsenic_concentration, 0) / mockMeasurements.length,
      minArsenic: Math.min(...mockMeasurements.map(m => m.arsenic_concentration)),
      maxArsenic: Math.max(...mockMeasurements.map(m => m.arsenic_concentration)),
      totalStations: mockStations.length,
      totalMeasurements: mockMeasurements.length,
    };

    setStations(mockStations);
    setMeasurements(mockMeasurements);
    setPredictions(mockPredictions);
    setSummaryStats(mockStats);

    const latest = mockMeasurements.reduce((acc, m) => {
      const existing = acc[m.station_id];
      if (!existing || new Date(m.measured_at) > new Date(existing.measured_at)) {
        acc[m.station_id] = m;
      }
      return acc;
    }, {});
    setLatestMeasurements(Object.values(latest));
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const refetch = useCallback(() => {
    fetchAllData();
  }, [fetchAllData]);

  return {
    stations,
    measurements,
    predictions,
    summaryStats,
    latestMeasurements,
    loading,
    error,
    refetch,
  };
}

export function useStation(stationId) {
  const [station, setStation] = useState(null);
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!stationId) return;

    const fetchStation = async () => {
      try {
        setLoading(true);
        const [stationRes, measurementsRes] = await Promise.all([
          arsenicApi.getStation(stationId),
          arsenicApi.getMeasurements({ station_id: stationId, limit: 200 }),
        ]);
        setStation(stationRes.data);
        setMeasurements(extractList(measurementsRes.data).map(normalizeMeasurement));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStation();
  }, [stationId]);

  return { station, measurements, loading, error };
}

export function usePredictions(stationId) {
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!stationId) return;

    const fetchPredictions = async () => {
      try {
        setLoading(true);
        const res = await arsenicApi.getPredictions();
        const list = extractList(res.data).map((p) => normalizePrediction(p, []));
        const found = list.find((p) => p.station_id === stationId) || null;
        setPredictions(found);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPredictions();
  }, [stationId]);

  const runPrediction = useCallback(async (modelType = 'random_forest') => {
    try {
      setLoading(true);
      const res = await arsenicApi.runPrediction(stationId, { model_type: modelType });
      setPredictions(res.data);
      return res.data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [stationId]);

  return { predictions, loading, error, runPrediction };
}