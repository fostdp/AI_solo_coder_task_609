import { Router, Request, Response } from 'express';
import { getDb } from '../database';

const router = Router();

interface TimeSeriesPoint {
  timestamp: string;
  leakage_rate: number;
  friction_force: number;
  pressure_diff: number;
  seal_wear: number;
}

router.get('/leakage', (req: Request, res: Response) => {
  const db = getDb();
  const { limit = '100', params_id } = req.query;
  
  let sql = `
    SELECT created_at as timestamp, leakage_rate, friction_force, pressure_diff, seal_wear
    FROM leakage_snapshots
  `;
  
  const params: any[] = [];
  
  if (params_id) {
    sql += ' WHERE params_id = ?';
    params.push(params_id);
  }
  
  sql += ' ORDER BY created_at DESC LIMIT ?';
  params.push(parseInt(limit as string));

  db.all(sql, params, (err, rows: TimeSeriesPoint[]) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    const timeSeries = rows.reverse().map(row => ({
      timestamp: row.timestamp,
      leakageRate: row.leakage_rate,
      frictionForce: row.friction_force,
      pressureDiff: row.pressure_diff,
      sealWear: row.seal_wear
    }));
    
    res.json({
      data: timeSeries,
      summary: {
        count: timeSeries.length,
        avgLeakageRate: timeSeries.length > 0 
          ? timeSeries.reduce((s, p) => s + p.leakageRate, 0) / timeSeries.length 
          : 0,
        maxLeakageRate: timeSeries.length > 0 
          ? Math.max(...timeSeries.map(p => p.leakageRate)) 
          : 0,
        avgFrictionForce: timeSeries.length > 0 
          ? timeSeries.reduce((s, p) => s + p.frictionForce, 0) / timeSeries.length 
          : 0
      }
    });
  });
});

router.get('/simulate', (req: Request, res: Response) => {
  const { 
    duration = '60', 
    interval = '1',
    basePressure = '10',
    baseWear = '0.2',
    pressureVariation = '2',
    wearRate = '0.001'
  } = req.query;
  
  const durationSec = parseInt(duration as string);
  const intervalSec = parseInt(interval as string);
  const points = Math.floor(durationSec / intervalSec);
  
  const baseP = parseFloat(basePressure as string);
  const baseW = parseFloat(baseWear as string);
  const pVar = parseFloat(pressureVariation as string);
  const wRate = parseFloat(wearRate as string);
  
  const timeSeries: {
    timestamp: string;
    leakageRate: number;
    frictionForce: number;
    pressureDiff: number;
    sealWear: number;
  }[] = [];
  
  const now = Date.now();
  
  for (let i = 0; i < points; i++) {
    const timestamp = new Date(now - (points - i) * intervalSec * 1000).toISOString();
    const timeProgress = i / points;
    
    const pressure = baseP + Math.sin(timeProgress * Math.PI * 4) * pVar + 
                     (Math.random() - 0.5) * pVar * 0.3;
    const wear = Math.min(0.95, baseW + wRate * i + (Math.random() - 0.5) * 0.01);
    
    const d = 0.1;
    const L = 0.02;
    const deltaP = pressure * 1e6;
    const mu = 0.03;
    const circumference = Math.PI * d;
    
    const nominalGap = 0.001;
    const wearDepth = wear * 0.015;
    const initialGap = nominalGap + wearDepth;
    
    const avgPressure = deltaP / 2;
    const compliance = 5e-11;
    const elasticDeformation = compliance * avgPressure;
    const preload = 0.0005;
    const effectiveGap = Math.max(0.0001, initialGap - elasticDeformation + preload);
    
    const h_m = effectiveGap / 1000;
    const leakageRate = (circumference * Math.pow(h_m, 3) * deltaP) / (12 * mu * L) * 1e6;
    
    const contactPressure = deltaP * 0.4;
    const contactArea = circumference * L * Math.max(0.15, 1 - wear * 0.5);
    const frictionCoeff = 0.05 + wear * 0.08;
    const frictionForce = frictionCoeff * contactPressure * contactArea;
    
    timeSeries.push({
      timestamp,
      leakageRate: Math.max(0.001, leakageRate),
      frictionForce: Math.max(1, frictionForce),
      pressureDiff: Math.max(0.5, pressure),
      sealWear: wear
    });
  }
  
  res.json({
    data: timeSeries,
    summary: {
      count: timeSeries.length,
      duration: durationSec,
      interval: intervalSec,
      avgLeakageRate: timeSeries.reduce((s, p) => s + p.leakageRate, 0) / timeSeries.length,
      maxLeakageRate: Math.max(...timeSeries.map(p => p.leakageRate)),
      avgFrictionForce: timeSeries.reduce((s, p) => s + p.frictionForce, 0) / timeSeries.length
    }
  });
});

export default router;
