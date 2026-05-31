import { Snapshot } from '../App';
import { formatNumber } from '../utils/calculation';

interface SnapshotHistoryProps {
  snapshots: Snapshot[];
  onRefresh: () => void;
}

export default function SnapshotHistory({ snapshots, onRefresh }: SnapshotHistoryProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getWearColor = (wear: number) => {
    if (wear < 0.3) return 'text-green-400';
    if (wear < 0.6) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getLeakageColor = (rate: number) => {
    if (rate < 0.1) return 'text-green-400';
    if (rate < 1) return 'text-yellow-400';
    if (rate < 5) return 'text-orange-400';
    return 'text-red-400';
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="title-font text-xl font-bold text-blue-400 flex items-center gap-2">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
          </svg>
          历史快照
        </h2>
        <button
          onClick={onRefresh}
          className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors"
          title="刷新"
        >
          <svg className="w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {snapshots.length === 0 ? (
        <div className="text-center py-8">
          <svg className="w-12 h-12 mx-auto text-slate-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
          </svg>
          <p className="text-slate-500 text-sm">暂无快照记录</p>
          <p className="text-slate-600 text-xs mt-1">调整参数后点击"保存当前状态"</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
          {snapshots.slice(0, 20).map((snapshot) => (
            <div
              key={snapshot.id}
              className="p-3 rounded-xl bg-slate-800/50 border border-slate-700 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500">{formatDate(snapshot.created_at)}</span>
                <div className="flex gap-2">
                  <span className={`text-xs font-mono font-bold ${getLeakageColor(snapshot.leakage_rate)}`}>
                    {formatNumber(snapshot.leakage_rate, 2)} mL/min
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">压力差: </span>
                  <span className="text-blue-400 font-mono">{snapshot.pressure_diff.toFixed(1)} MPa</span>
                </div>
                <div>
                  <span className="text-slate-500">密封磨损: </span>
                  <span className={`font-mono font-bold ${getWearColor(snapshot.seal_wear)}`}>
                    {(snapshot.seal_wear * 100).toFixed(0)}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">摩擦力: </span>
                  <span className="text-purple-400 font-mono">{formatNumber(snapshot.friction_force, 1)} N</span>
                </div>
                <div>
                  <span className="text-slate-500">温度: </span>
                  <span className="text-orange-400 font-mono">{snapshot.temperature}°C</span>
                </div>
              </div>

              {snapshot.notes && (
                <div className="mt-2 pt-2 border-t border-slate-700">
                  <p className="text-xs text-slate-400 truncate">
                    <span className="text-slate-500">备注: </span>
                    {snapshot.notes}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-slate-700">
        <div className="text-xs text-slate-500 flex items-center justify-between">
          <span>共 {snapshots.length} 条记录</span>
          <span className="text-slate-600">最多显示50条</span>
        </div>
      </div>
    </div>
  );
}
