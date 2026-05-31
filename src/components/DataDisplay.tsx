import { SimulationParams, SimulationResult } from '../App';
import { formatNumber } from '../utils/calculation';

interface DataDisplayProps {
  params: SimulationParams;
  result: SimulationResult | null;
}

export default function DataDisplay({ params, result }: DataDisplayProps) {
  const getLeakageLevel = (rate: number) => {
    if (rate < 0.1) return { level: '正常', color: 'text-green-400', bg: 'bg-green-500/20' };
    if (rate < 1) return { level: '轻微泄漏', color: 'text-yellow-400', bg: 'bg-yellow-500/20' };
    if (rate < 5) return { level: '中等泄漏', color: 'text-orange-400', bg: 'bg-orange-500/20' };
    return { level: '严重泄漏', color: 'text-red-400', bg: 'bg-red-500/20' };
  };

  const getFlowRegime = (re: number) => {
    if (re < 2000) return { regime: '层流', color: 'text-blue-400' };
    if (re < 4000) return { regime: '过渡流', color: 'text-yellow-400' };
    return { regime: '湍流', color: 'text-red-400' };
  };

  if (!result) return null;

  const leakageInfo = getLeakageLevel(result.leakageRate);
  const flowInfo = getFlowRegime(result.reynoldsNumber);

  return (
    <div className="w-full">
      <h2 className="title-font text-xl font-bold text-blue-400 mb-6 flex items-center gap-2">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        计算结果
      </h2>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className={`p-4 rounded-xl ${leakageInfo.bg} border border-current/30`}>
          <div className="text-xs text-slate-400 mb-1">内泄漏率</div>
          <div className={`text-2xl font-bold font-mono ${leakageInfo.color}`}>
            {formatNumber(result.leakageRate, 3)}
          </div>
          <div className="text-xs text-slate-500">mL/min</div>
          <div className={`mt-2 text-xs font-medium ${leakageInfo.color}`}>
            {leakageInfo.level}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-purple-500/20 border border-purple-500/30">
          <div className="text-xs text-slate-400 mb-1">摩擦力</div>
          <div className="text-2xl font-bold font-mono text-purple-400">
            {formatNumber(result.frictionForce, 1)}
          </div>
          <div className="text-xs text-slate-500">N</div>
        </div>

        <div className="p-4 rounded-xl bg-cyan-500/20 border border-cyan-500/30">
          <div className="text-xs text-slate-400 mb-1">有效间隙</div>
          <div className="text-2xl font-bold font-mono text-cyan-400">
            {formatNumber(result.effectiveClearance, 4)}
          </div>
          <div className="text-xs text-slate-500">mm</div>
        </div>

        <div className="p-4 rounded-xl bg-teal-500/20 border border-teal-500/30">
          <div className="text-xs text-slate-400 mb-1">密封变形</div>
          <div className="text-2xl font-bold font-mono text-teal-400">
            {result.deformation ? formatNumber(result.deformation, 5) : '0'}
          </div>
          <div className="text-xs text-slate-500">mm</div>
          <div className={`mt-2 text-xs font-medium ${result.converged ? 'text-green-400' : 'text-yellow-400'}`}>
            {result.converged ? `收敛 (${result.iterations}次)` : '未收敛'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-pink-500/20 border border-pink-500/30">
          <div className="text-xs text-slate-400 mb-1">雷诺数</div>
          <div className={`text-2xl font-bold font-mono ${flowInfo.color}`}>
            {formatNumber(result.reynoldsNumber, 0)}
          </div>
          <div className={`mt-2 text-xs font-medium ${flowInfo.color}`}>
            {flowInfo.regime}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700">
          <h3 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
            <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            压力分布 (沿密封长度)
          </h3>
          <div className="h-32 flex items-end gap-1">
            {result.pressureDistribution.map((p, i) => (
              <div
                key={i}
                className="flex-1 rounded-t transition-all duration-300"
                style={{
                  height: `${(p / params.pressureDiff) * 100}%`,
                  background: `linear-gradient(to top, #3b82f6, #60a5fa)`
                }}
                title={`位置 ${i}: ${p.toFixed(2)} MPa`}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 text-xs text-slate-500">
            <span>高压侧</span>
            <span>低压侧</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700">
          <h3 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
            <svg className="w-4 h-4 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            缝隙流速剖面
          </h3>
          <div className="h-32 flex items-center justify-center">
            <svg viewBox="0 0 200 100" className="w-full h-full">
              <defs>
                <linearGradient id="velocityGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#fb923c" />
                  <stop offset="100%" stopColor="#f97316" />
                </linearGradient>
              </defs>
              <path
                d={`M 20 10 ${result.velocityProfile.map((v, i) => 
                  `L ${20 + (v / Math.max(...result.velocityProfile) * 150)} ${10 + i * 4}`
                ).join(' ')} M 20 90 ${result.velocityProfile.map((v, i) => 
                  `L ${20 + (v / Math.max(...result.velocityProfile) * 150)} ${90 - i * 4}`
                ).join(' ')}`}
                fill="url(#velocityGradient)"
                fillOpacity="0.3"
                stroke="#f97316"
                strokeWidth="2"
              />
              <line x1="20" y1="50" x2="180" y2="50" stroke="#64748b" strokeWidth="1" strokeDasharray="4" />
            </svg>
          </div>
          <div className="flex justify-between mt-2 text-xs text-slate-500">
            <span>壁面</span>
            <span>中心</span>
            <span>壁面</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700">
          <h3 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
            <svg className="w-4 h-4 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
            </svg>
            间隙分布 (沿密封长度)
          </h3>
          <div className="h-32 flex items-end gap-1">
            {result.gapDistribution?.map((g, i) => {
              const maxGap = Math.max(...(result.gapDistribution || [1]));
              const minGap = Math.min(...(result.gapDistribution || [0]));
              const normalized = maxGap > minGap ? (g - minGap) / (maxGap - minGap) : 0.5;
              return (
                <div
                  key={i}
                  className="flex-1 rounded-t transition-all duration-300"
                  style={{
                    height: `${20 + normalized * 70}%`,
                    background: `linear-gradient(to top, #14b8a6, #5eead4)`
                  }}
                  title={`位置 ${i}: ${g.toFixed(5)} mm`}
                />
              );
            })}
          </div>
          <div className="flex justify-between mt-2 text-xs text-slate-500">
            <span>高压侧</span>
            <span>低压侧</span>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 rounded-xl bg-slate-800/30 border border-slate-700/50">
        <h4 className="text-sm font-medium text-slate-400 mb-3">统一求解模型参考</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-2">
            <div className="text-slate-500">缝隙流 (泊肃叶):</div>
            <div className="font-mono text-blue-300 bg-slate-900/50 px-3 py-2 rounded">
              Q = π·d·h³·ΔP / (12·μ·L)
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-slate-500">磨损间隙模型:</div>
            <div className="font-mono text-yellow-300 bg-slate-900/50 px-3 py-2 rounded">
              h_wear = h₀ + k·wear
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-slate-500">流固耦合 (迭代求解):</div>
            <div className="font-mono text-teal-300 bg-slate-900/50 px-3 py-2 rounded">
              h_eff = f(P, E, ε₀, wear)
            </div>
          </div>
        </div>
        <div className="mt-3 text-xs text-slate-600">
          模型参数: C=5e-11 m/Pa (顺从系数), k=0.015 mm (磨损系数), h₀=0.5× (初始间隙), δ₀=0.0005 mm (预压)
        </div>
      </div>
    </div>
  );
}
