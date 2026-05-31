import axios from 'axios';
import { Snapshot } from '../App';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface SaveSnapshotParams {
  params_id?: number;
  pressure_diff: number;
  seal_wear: number;
  leakage_rate: number;
  friction_force: number;
  temperature: number;
  notes: string;
}

export interface TimeSeriesPoint {
  timestamp: string;
  leakageRate: number;
  frictionForce: number;
  pressureDiff: number;
  sealWear: number;
}

export interface TimeSeriesResponse {
  data: TimeSeriesPoint[];
  summary: {
    count: number;
    avgLeakageRate: number;
    maxLeakageRate: number;
    avgFrictionForce: number;
    duration?: number;
    interval?: number;
  };
}

export async function getSnapshots(): Promise<Snapshot[]> {
  const response = await api.get('/snapshots');
  return response.data;
}

export async function saveSnapshot(data: SaveSnapshotParams): Promise<Snapshot> {
  const response = await api.post('/snapshots', data);
  return response.data;
}

export async function deleteSnapshot(id: number): Promise<void> {
  await api.delete(`/snapshots/${id}`);
}

export async function calculateLeakageServer(params: {
  pressureDiff: number;
  sealWear: number;
  pistonDiameter?: number;
  sealClearance?: number;
  viscosity?: number;
  sealLength?: number;
}) {
  const response = await api.post('/calculate', params);
  return response.data;
}

export async function getLeakageTimeSeries(limit: number = 100, paramsId?: number): Promise<TimeSeriesResponse> {
  const response = await api.get('/timeseries/leakage', {
    params: { limit, params_id: paramsId }
  });
  return response.data;
}

export async function simulateTimeSeries(params: {
  duration?: number;
  interval?: number;
  basePressure?: number;
  baseWear?: number;
  pressureVariation?: number;
  wearRate?: number;
}): Promise<TimeSeriesResponse> {
  const response = await api.get('/timeseries/simulate', { params });
  return response.data;
}

export default api;
