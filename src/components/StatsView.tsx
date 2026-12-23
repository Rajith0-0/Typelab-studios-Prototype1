import React, { useMemo, useState } from 'react';
import { Download, Trash2, ArrowRight } from 'lucide-react';
import { TestResult } from '../types';
import {
  buildSmoothPath,
  exportHistoryToCsv,
  formatSessionDuration,
  formatShortDate,
  getModeLabel,
} from '../utils/stats';

interface StatsViewProps {
  history: TestResult[];
  onInspectResult: (result: TestResult) => void;
  onClearHistory: () => void;
  onStartTyping: () => void;
}

const PB_SLOTS: Array<{ label: string; mode: 'time' | 'words'; value: number }> = [
  { label: '15s', mode: 'time', value: 15 },
  { label: '30s', mode: 'time', value: 30 },
  { label: '60s', mode: 'time', value: 60 },
  { label: '120s', mode: 'time', value: 120 },
  { label: '10w', mode: 'words', value: 10 },
  { label: '25w', mode: 'words', value: 25 },
  { label: '50w', mode: 'words', value: 50 },
  { label: '100w', mode: 'words', value: 100 },
];

export const StatsView: React.FC<StatsViewProps> = ({
  history,
  onInspectResult,
  onClearHistory,
  onStartTyping,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'time' | 'words' | 'quote'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    if (filterMode === 'all') return history;
    return history.filter((r) => r.mode === filterMode);
  }, [filterMode, history]);

  const summary = useMemo(() => {
    if (history.length === 0) {
      return { avgWpm: 0, avgAcc: 0, bestWpm: 0, totalTime: 0 };
    }
    const avgWpm = Math.round(history.reduce((s, r) => s + r.wpm, 0) / history.length);
    const avgAcc = Math.round(history.reduce((s, r) => s + r.acc, 0) / history.length);
    const bestWpm = Math.max(...history.map((r) => r.wpm));
    const totalTime = history.reduce((s, r) => s + r.elapsedSeconds, 0);
    return { avgWpm, avgAcc, bestWpm, totalTime };
  }, [history]);

  const trend = useMemo(() => {
    const recent = [...filtered].slice(0, 24).reverse();
    if (recent.length < 2) return null;
    const W = 820;
    const H = 180;
    const pad = { top: 18, right: 20, bottom: 26, left: 42 };
    const pW = W - pad.left - pad.right;
    const pH = H - pad.top - pad.bottom;
    const maxWpm = Math.ceil((Math.max(40, ...recent.map((r) => r.wpm)) * 1.15) / 20) * 20;
    const pts = recent.map((r, i) => ({
      x: pad.left + (i / (recent.length - 1)) * pW,
      y: pad.top + pH - (r.wpm / maxWpm) * pH,
      wpm: r.wpm,
    }));
    const d = buildSmoothPath(pts, 0.24);
    const ticks = [0, Math.round(maxWpm / 2), maxWpm];
    return { W, H, pad, pH, maxWpm, pts, d, ticks };
  }, [filtered]);

  if (history.length === 0) {
    return (
      <div className="kf-view-enter mx-auto flex w-full max-w-[760px] flex-col items-center justify-center px-5 py-20 text-center">
        <h1
          className="font-display-kf text-3xl sm:text-4xl font-semibold tracking-tight"
          style={{ color: 'var(--kf-text)' }}
        >
          No sessions recorded yet
        </h1>
        <p className="mt-3 max-w-[46ch] text-sm leading-relaxed" style={{ color: 'var(--kf-muted)' }}>
          Finish a typing test to build your personal best grid, speed progression curve, and replayable session log. Everything stays saved locally in your browser.
        </p>
        <button
          type="button"
          onClick={onStartTyping}
          className="kf-focus mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95"
          style={{
            backgroundColor: 'var(--kf-accent)',
            color: 'var(--kf-accent-ink)',
          }}
        >
          Start typing
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="kf-view-enter mx-auto flex w-full max-w-[1120px] flex-col gap-9 px-5 py-6 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="font-display-kf text-3xl sm:text-4xl font-semibold tracking-tight"
            style={{ color: 'var(--kf-text)' }}
          >
            Progress &amp; history
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--kf-muted)' }}>
            {history.length} saved {history.length === 1 ? 'session' : 'sessions'} · {formatSessionDuration(summary.totalTime)} total typing time
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportHistoryToCsv(history)}
            className="kf-focus inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--kf-surface)',
              border: '1px solid var(--kf-border)',
              color: 'var(--kf-text)',
            }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="kf-focus inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--kf-surface)',
                border: '1px solid var(--kf-border)',
                color: 'var(--kf-muted)',
              }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="kf-focus rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--kf-error)', color: '#fff' }}
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="kf-focus rounded-lg px-2.5 py-2 text-xs cursor-pointer"
                style={{ color: 'var(--kf-muted)' }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Top Aggregate Numbers (unboxed hairline layout) */}
      <div
        className="grid grid-cols-2 gap-6 py-5 sm:grid-cols-4"
        style={{
          borderTop: '1px solid var(--kf-border)',
          borderBottom: '1px solid var(--kf-border)',
        }}
      >
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--kf-muted)' }}>highest wpm</div>
          <div className="font-mono-kf mt-1 text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--kf-accent)' }}>
            {summary.bestWpm}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--kf-muted)' }}>average wpm</div>
          <div className="font-mono-kf mt-1 text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--kf-text)' }}>
            {summary.avgWpm}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--kf-muted)' }}>average acc</div>
          <div className="font-mono-kf mt-1 text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--kf-text)' }}>
            {summary.avgAcc}%
          </div>
        </div>
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--kf-muted)' }}>tests completed</div>
          <div className="font-mono-kf mt-1 text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--kf-text)' }}>
            {history.length}
          </div>
        </div>
      </div>

      {/* Personal Bests Grid */}
      <div>
        <h2 className="mb-3 text-xs font-semibold" style={{ color: 'var(--kf-muted)' }}>
          Personal bests
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {PB_SLOTS.map((slot) => {
            const matches = history.filter((r) => r.mode === slot.mode && r.modeValue === slot.value);
            const best = matches.length > 0 ? matches.reduce((a, b) => (b.wpm > a.wpm ? b : a)) : null;
            return (
              <button
                key={slot.label}
                type="button"
                disabled={!best}
                onClick={() => best && onInspectResult(best)}
                className="kf-focus flex flex-col items-start rounded-xl px-3.5 py-3 text-left transition-opacity duration-150 disabled:opacity-45 cursor-pointer"
                style={{
                  backgroundColor: 'var(--kf-surface)',
                  border: '1px solid var(--kf-border)',
                }}
              >
                <span className="font-mono-kf text-[11px]" style={{ color: 'var(--kf-muted)' }}>
                  {slot.label}
                </span>
                <span className="font-mono-kf mt-1 text-xl font-semibold" style={{ color: best ? 'var(--kf-chart-wpm)' : 'var(--kf-muted)' }}>
                  {best ? best.wpm : '—'}
                </span>
                <span className="font-mono-kf text-[11px]" style={{ color: 'var(--kf-muted)' }}>
                  {best ? `${best.acc}%` : 'no run'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Trend Spline Chart */}
      {trend && (
        <div
          className="rounded-xl p-5"
          style={{
            backgroundColor: 'var(--kf-surface)',
            border: '1px solid var(--kf-border)',
          }}
        >
          <div className="mb-3 flex items-center justify-between text-xs" style={{ color: 'var(--kf-muted)' }}>
            <span>Recent speed curve</span>
            <span className="font-mono-kf">last {trend.pts.length} sessions</span>
          </div>
          <svg viewBox={`0 0 ${trend.W} ${trend.H}`} className="w-full h-auto overflow-visible">
            {trend.ticks.map((t) => {
              const y = trend.pad.top + trend.pH - (t / trend.maxWpm) * trend.pH;
              return (
                <g key={t}>
                  <line x1={trend.pad.left} x2={trend.W - trend.pad.right} y1={y} y2={y} stroke="var(--kf-border)" />
                  <text x={trend.pad.left - 8} y={y + 3.5} textAnchor="end" fontSize={10.5} fill="var(--kf-muted)" className="font-mono-kf">
                    {t}
                  </text>
                </g>
              );
            })}
            <path d={trend.d} fill="none" stroke="var(--kf-chart-wpm)" strokeWidth={2.5} className="kf-draw-path" />
            {trend.pts.map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r={3} fill="var(--kf-chart-wpm)" />
            ))}
          </svg>
        </div>
      )}

      {/* Filterable Session History Table */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xs font-semibold" style={{ color: 'var(--kf-muted)' }}>
            Session history
          </h2>
          <div
            className="flex items-center gap-1 rounded-lg p-1"
            style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)' }}
          >
            {(['all', 'time', 'words', 'quote'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFilterMode(m)}
                className="kf-focus rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors duration-150"
                style={{
                  backgroundColor: filterMode === m ? 'var(--kf-accent)' : 'transparent',
                  color: filterMode === m ? 'var(--kf-accent-ink)' : 'var(--kf-muted)',
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl" style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)' }}>
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--kf-border)', color: 'var(--kf-muted)' }} className="text-xs">
                <th className="px-4 py-3 text-left font-medium">Mode</th>
                <th className="px-4 py-3 text-right font-medium">WPM</th>
                <th className="px-4 py-3 text-right font-medium">Raw</th>
                <th className="px-4 py-3 text-right font-medium">Acc</th>
                <th className="px-4 py-3 text-right font-medium">Consistency</th>
                <th className="px-4 py-3 text-right font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 50).map((r) => (
                <tr
                  key={r.id}
                  onClick={() => onInspectResult(r)}
                  className="cursor-pointer transition-colors duration-100 hover:bg-white/[0.04]"
                  style={{ borderBottom: '1px solid var(--kf-border)' }}
                >
                  <td className="px-4 py-2.5 text-left" style={{ color: 'var(--kf-text)' }}>
                    <span className="font-mono-kf">{getModeLabel(r)}</span>
                    <span className="ml-2 text-xs" style={{ color: 'var(--kf-muted)' }}>· {r.wordBank}</span>
                  </td>
                  <td className="font-mono-kf px-4 py-2.5 text-right font-semibold" style={{ color: 'var(--kf-chart-wpm)' }}>
                    {r.wpm}
                  </td>
                  <td className="font-mono-kf px-4 py-2.5 text-right" style={{ color: 'var(--kf-muted)' }}>
                    {r.raw}
                  </td>
                  <td className="font-mono-kf px-4 py-2.5 text-right" style={{ color: 'var(--kf-text)' }}>
                    {r.acc}%
                  </td>
                  <td className="font-mono-kf px-4 py-2.5 text-right" style={{ color: 'var(--kf-muted)' }}>
                    {r.consistency}%
                  </td>
                  <td className="font-mono-kf px-4 py-2.5 text-right text-xs" style={{ color: 'var(--kf-muted)' }}>
                    {formatShortDate(r.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
