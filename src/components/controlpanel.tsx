import { useState } from 'react';
import { SimulationParams } from '../App';

interface ControlPanelProps {
  params: SimulationParams;
  setParams: (params: SimulationParams) => void;
  isAnimating: boolean;
  setIsAnimating: (value: boolean) => void;
  onSaveSnapshot: (notes: string) => void;
}

export default function ControlPanel({
  params,
  setParams,
  isAnimating,
  setIsAnimating,
  onSaveSnapshot
}: ControlPanelProps) {
  const [notes, setNotes] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleParamChange = (key: keyof SimulationParams, value: number) => {
    setParams({
      ...params,
      [key]: value
    });
  };

  const handleSave = () => {
    onSaveSnapshot(notes);
    setNotes('');
  };

  const getWearStatus = (wear: number) => {
    if (wear < 0.3) return { text: '正常', color: 'text-green-400', bg: 'bg-green-500' };
    if (wear < 0.6) return { text: '轻微磨损', color: 'text-yellow-400', bg: 'bg-yellow-500' };
    return { text: '严重磨损', color: 'text-red-400', bg: 'bg-red-500' };
  };

  const wearStatus = getWearStatus(params.sealWear);

  return (
    <div className="w-full">
      <h2 className="title-font text-xl font-bold text-blue-400 mb-6 flex items-center gap-2">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
        参数控制
      </h2>

      <div className="mb-6 p-4 rounded-xl bg-slate-800/50 border border-slate-700">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-400">密封状态</span>
          <span className={`font-bold ${wearStatus.color}`}>{wearStatus.text}</span>
        </div>
        <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full ${wearStatus.bg} transition-all duration-300`}
            style={{ width: `${params.sealWear * 100}%` }}
          />
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium text-slate-300">压力差 ΔP</label>
            <span className="text-blue-400 font-mono font-bold">{params.pressureDiff.toFixed(1)} MPa</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="30"
            step="0.5"
            value={params.pressureDiff}
            onChange={(e) => handleParamChange('pressureDiff', parseFloat(e.target.value))}
            className="w-full slider-track cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>0.5 MPa</span>
            <span>30 MPa</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium text-slate-300">密封磨损程度</label>
            <span className={`font-mono font-bold ${wearStatus.color}`}>{(params.sealWear * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={params.sealWear}
            onChange={(e) => handleParamChange('sealWear', parseFloat(e.target.value))}
            className="w-full slider-track cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>新密封</span>
            <span>完全失效</span>
          </div>
        </div>

        <div className="border-t border-slate-700 pt-4">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center justify-between w-full text-sm text-slate-400 hover:text-slate-300 transition-colors"
          >
            <span>高级参数</span>
            <svg
              className={`w-5 h-5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showAdvanced && (
            <div className="mt-4 space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-slate-400">活塞直径</label>
                  <span className="text-slate-300 font-mono text-sm">{params.pistonDiameter} mm</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="200"
                  step="10"
                  value={params.pistonDiameter}
                  onChange={(e) => handleParamChange('pistonDiameter', parseFloat(e.target.value))}
                  className="w-full slider-track cursor-pointer opacity-70"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-slate-400">初始密封间隙</label>
                  <span className="text-slate-300 font-mono text-sm">{params.sealClearance.toFixed(3)} mm</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.05"
                  step="0.005"
                  value={params.sealClearance}
                  onChange={(e) => handleParamChange('sealClearance', parseFloat(e.target.value))}
                  className="w-full slider-track cursor-pointer opacity-70"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-slate-400">油液粘度</label>
                  <span className="text-slate-300 font-mono text-sm">{params.viscosity.toFixed(3)} Pa·s</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.1"
                  step="0.005"
                  value={params.viscosity}
                  onChange={(e) => handleParamChange('viscosity', parseFloat(e.target.value))}
                  className="w-full slider-track cursor-pointer opacity-70"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-slate-400">密封长度</label>
                  <span className="text-slate-300 font-mono text-sm">{params.sealLength} mm</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="50"
                  step="5"
                  value={params.sealLength}
                  onChange={(e) => handleParamChange('sealLength', parseFloat(e.target.value))}
                  className="w-full slider-track cursor-pointer opacity-70"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={() => setIsAnimating(!isAnimating)}
            className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
              isAnimating
                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/50 hover:bg-orange-500/30'
                : 'bg-green-500/20 text-green-400 border border-green-500/50 hover:bg-green-500/30'
            }`}
          >
            {isAnimating ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                暂停
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                播放
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setParams({
                pressureDiff: 10,
                sealWear: 0.2,
                pistonDiameter: 100,
                sealClearance: 0.02,
                viscosity: 0.03,
                sealLength: 20
              });
            }}
            className="py-3 px-4 rounded-xl font-medium bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 transition-all"
            title="重置参数"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        <div className="border-t border-slate-700 pt-4">
          <label className="text-sm font-medium text-slate-400 mb-2 block">保存快照备注</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="输入备注信息..."
            className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700 text-slate-300 placeholder-slate-500 focus:border-blue-500 focus:outline-none transition-colors resize-none"
            rows={2}
          />
          <button
            onClick={handleSave}
            className="w-full mt-3 py-3 px-4 rounded-xl font-medium bg-blue-500/20 text-blue-400 border border-blue-500/50 hover:bg-blue-500/30 transition-all flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            保存当前状态
          </button>
        </div>
      </div>
    </div>
  );
}
