import { useState, useEffect } from 'react';
import HydraulicCylinderSimulator from './components/HydraulicCylinderSimulator';
import ControlPanel from './components/ControlPanel';
import DataDisplay from './components/DataDisplay';
import SnapshotHistory from './components/SnapshotHistory';
import { calculateLeakage } from './utils/calculation';
import { saveSnapshot, getSnapshots } from './services/api';

export interface SimulationParams {
  pressureDiff: number;
  sealWear: number;
  pistonDiameter: number;
  sealClearance: number;
  viscosity: number;
  sealLength: number;
}

export interface SimulationResult {
  leakageRate: number;
  frictionForce: number;
  effectiveClearance: number;
  reynoldsNumber: number;
  pressureDistribution: number[];
  velocityProfile: number[];
}

export interface Snapshot {
  id: number;
  pressure_diff: number;
  seal_wear: number;
  leakage_rate: number;
  friction_force: number;
  temperature: number;
  notes: string;
  created_at: string;
  params_name?: string;
}

function App() {
  const [params, setParams] = useState<SimulationParams>({
    pressureDiff: 10,
    sealWear: 0.2,
    pistonDiameter: 100,
    sealClearance: 0.02,
    viscosity: 0.03,
    sealLength: 20
  });

  const [result, setResult] = useState<SimulationResult | null>(null);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [isAnimating, setIsAnimating] = useState(true);

  useEffect(() => {
    const calcResult = calculateLeakage(params);
    setResult(calcResult);
  }, [params]);

  useEffect(() => {
    loadSnapshots();
  }, []);

  const loadSnapshots = async () => {
    try {
      const data = await getSnapshots();
      setSnapshots(data);
    } catch (error) {
      console.error('加载快照失败:', error);
    }
  };

  const handleSaveSnapshot = async (notes: string) => {
    if (!result) return;
    
    try {
      await saveSnapshot({
        pressure_diff: params.pressureDiff,
        seal_wear: params.sealWear,
        leakage_rate: result.leakageRate,
        friction_force: result.frictionForce,
        temperature: 40,
        notes
      });
      loadSnapshots();
    } catch (error) {
      console.error('保存快照失败:', error);
    }
  };

  return (
    <div className="min-h-screen p-6">
      <header className="mb-8 text-center">
        <h1 className="title-font text-4xl font-bold text-blue-400 glow-text mb-2">
          液压缸内泄漏模拟器
        </h1>
        <p className="text-slate-400">
          基于缝隙流理论的密封泄漏实时仿真系统
        </p>
      </header>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="data-card rounded-2xl p-6 glow-border">
            <HydraulicCylinderSimulator
              params={params}
              result={result}
              isAnimating={isAnimating}
            />
          </div>
          
          <div className="data-card rounded-2xl p-6">
            <DataDisplay params={params} result={result} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="data-card rounded-2xl p-6">
            <ControlPanel
              params={params}
              setParams={setParams}
              isAnimating={isAnimating}
              setIsAnimating={setIsAnimating}
              onSaveSnapshot={handleSaveSnapshot}
            />
          </div>

          <div className="data-card rounded-2xl p-6">
            <SnapshotHistory
              snapshots={snapshots}
              onRefresh={loadSnapshots}
            />
          </div>
        </div>
      </div>

      <footer className="mt-12 text-center text-slate-500 text-sm">
        <p>液压缸内泄漏模拟系统 v1.0 | 基于平行平板缝隙流模型</p>
      </footer>
    </div>
  );
}

export default App;
