import React, { useMemo, useState } from 'react';
import { SecondSample } from '../types';
import { buildSmoothPath } from '../utils/stats';

interface ResultsChartProps {
  timeline: SecondSample[];
}

export const ResultsChart: React.FC<ResultsChartProps> = ({ timeline }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 820;
  const height = 250;
  const pad = { top: 20, right: 44, bottom: 32, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const data = useMemo(() => {
    if (timeline.length === 0) {
      return [{ second: 1, wpm: 0, raw: 0, burst: 0, errors: 0 }];
    }
    return timeline;
  }, [timeline]);

  const { yTicks, xToPx, yToPx, errToPx, wpmPath, rawPath, areaPath, wpmPts, rawPts } =
    useMemo(() => {
      const peak = Math.max(40, ...data.map((d) => Math.max(d.wpm, d.raw)));
      const roundedMax = Math.ceil((peak * 1.15) / 20) * 20;
      const ticks: number[] = [];
      const steps = 4;
      for (let i = 0; i <= steps; i++) {
        ticks.push(Math.round((roundedMax / steps) * i));
      }

      const maxErr = Math.max(1, ...data.map((d) => d.errors));

      const xFn = (idx: number) =>
        data.length <= 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (data.length - 1)) * plotW;

      const yFn = (val: number) =>
        pad.top + plotH - (Math.min(roundedMax, Math.max(0, val)) / roundedMax) * plotH;

      const eFn = (err: number) =>
        pad.top + plotH - (Math.min(maxErr, Math.max(0, err)) / maxErr) * plotH;

      const wp = data.map((d, i) => ({ x: xFn(i), y: yFn(d.wpm) }));
      const rp = data.map((d, i) => ({ x: xFn(i), y: yFn(d.raw) }));
      const wPath = buildSmoothPath(wp, 0.22);
      const rPath = buildSmoothPath(rp, 0.24);
      const aPath =
        wp.length >= 2
          ? `${wPath} L ${wp[wp.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${wp[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
          : '';

      return {
        maxVal: roundedMax,
        yTicks: ticks,
        xToPx: xFn,
        yToPx: yFn,
        errToPx: eFn,
        wpmPath: wPath,
        rawPath: rPath,
        areaPath: aPath,
        wpmPts: wp,
        rawPts: rp,
      };
    }, [data, plotH, plotW]);

  const xLabelStep = data.length > 35 ? Math.ceil(data.length / 18) : data.length > 20 ? 2 : 1;

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;
  const hoverX = hoverIdx !== null ? xToPx(hoverIdx) : 0;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Words per minute and raw speed chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="kfWpmFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--kf-chart-wpm)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--kf-chart-wpm)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines + Y labels */}
        {yTicks.map((tick) => {
          const y = yToPx(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--kf-border)"
                strokeWidth={1}
              />
              <text
                x={pad.left - 10}
                y={y + 3.5}
                textAnchor="end"
                fontSize={10.5}
                fill="var(--kf-muted)"
                className="font-mono-kf"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Vertical gridlines + X axis ticks */}
        {data.map((d, i) => {
          const x = xToPx(i);
          const showLabel = i % xLabelStep === 0 || i === data.length - 1;
          return (
            <g key={`${d.second}-${i}`}>
              <line
                x1={x}
                x2={x}
                y1={pad.top}
                y2={pad.top + plotH}
                stroke="var(--kf-border)"
                strokeOpacity={0.45}
                strokeWidth={1}
              />
              {showLabel && (
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill="var(--kf-muted)"
                  className="font-mono-kf"
                >
                  {d.second}
                </text>
              )}
            </g>
          );
        })}

        {/* Axis Titles matching reference screenshot */}
        <text
          x={13}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          fontSize={10.5}
          fill="var(--kf-muted)"
          transform={`rotate(-90 13 ${pad.top + plotH / 2})`}
        >
          Words per Minute
        </text>
        <text
          x={width - 10}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          fontSize={10.5}
          fill="var(--kf-muted)"
          transform={`rotate(90 ${width - 10} ${pad.top + plotH / 2})`}
        >
          Errors
        </text>

        {/* Subtle area wash under WPM curve */}
        {areaPath && <path d={areaPath} fill="url(#kfWpmFill)" />}

        {/* Secondary Raw WPM smooth spline */}
        <path
          d={rawPath}
          fill="none"
          stroke="var(--kf-chart-raw)"
          strokeWidth={2}
          strokeLinecap="round"
          className="kf-draw-path"
        />

        {/* Primary WPM smooth spline */}
        <path
          d={wpmPath}
          fill="none"
          stroke="var(--kf-chart-wpm)"
          strokeWidth={2.75}
          strokeLinecap="round"
          className="kf-draw-path"
        />

        {/* Raw data dots */}
        {rawPts.map((pt, i) => (
          <circle
            key={`raw-${i}`}
            cx={pt.x}
            cy={pt.y}
            r={hoverIdx === i ? 4 : 2.3}
            fill="var(--kf-chart-raw)"
            className="transition-all duration-150"
          />
        ))}

        {/* WPM data dots */}
        {wpmPts.map((pt, i) => (
          <circle
            key={`wpm-${i}`}
            cx={pt.x}
            cy={pt.y}
            r={hoverIdx === i ? 5 : 2.8}
            fill="var(--kf-chart-wpm)"
            className="transition-all duration-150"
          />
        ))}

        {/* Error X markers */}
        {data.map((d, i) => {
          if (d.errors <= 0) return null;
          const x = xToPx(i);
          const y = errToPx(d.errors);
          return (
            <g key={`err-${i}`} transform={`translate(${x}, ${y})`}>
              <line x1={-3.5} y1={-3.5} x2={3.5} y2={3.5} stroke="var(--kf-error)" strokeWidth={1.8} strokeLinecap="round" />
              <line x1={3.5} y1={-3.5} x2={-3.5} y2={3.5} stroke="var(--kf-error)" strokeWidth={1.8} strokeLinecap="round" />
            </g>
          );
        })}

        {/* Hover crosshair */}
        {hoverIdx !== null && (
          <line
            x1={hoverX}
            x2={hoverX}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke="var(--kf-text)"
            strokeOpacity={0.28}
            strokeDasharray="3 3"
          />
        )}

        {/* Invisible hit targets for silky zero-lag tooltip */}
        {data.map((d, i) => {
          const x = xToPx(i);
          const stepW = data.length <= 1 ? plotW : plotW / (data.length - 1);
          return (
            <rect
              key={`hit-${d.second}-${i}`}
              x={x - stepW / 2}
              y={pad.top}
              width={stepW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
              onTouchStart={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {/* Interactive Tooltip */}
      {hovered && hoverIdx !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-lg px-3 py-2 text-xs"
          style={{
            left: `${Math.min(82, Math.max(8, (hoverX / width) * 100))}%`,
            transform: 'translateX(-50%)',
            backgroundColor: 'var(--kf-surface-strong)',
            border: '1px solid var(--kf-border)',
            color: 'var(--kf-text)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="font-mono-kf font-semibold mb-1" style={{ color: 'var(--kf-muted)' }}>
            {hovered.second}s
          </div>
          <div className="font-mono-kf flex items-center justify-between gap-4">
            <span style={{ color: 'var(--kf-chart-wpm)' }}>wpm</span>
            <span className="font-semibold">{hovered.wpm}</span>
          </div>
          <div className="font-mono-kf flex items-center justify-between gap-4">
            <span style={{ color: 'var(--kf-muted)' }}>raw</span>
            <span>{hovered.raw}</span>
          </div>
          {hovered.errors > 0 && (
            <div className="font-mono-kf flex items-center justify-between gap-4">
              <span style={{ color: 'var(--kf-error)' }}>errors</span>
              <span>{hovered.errors}</span>
            </div>
          )}
        </div>
      )}

      {/* Quiet Legend */}
      <div className="mt-1 flex items-center justify-end gap-4 pr-10 text-[11px]" style={{ color: 'var(--kf-muted)' }}>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-[2px] w-3 rounded" style={{ backgroundColor: 'var(--kf-chart-wpm)' }} />
          wpm
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-[2px] w-3 rounded" style={{ backgroundColor: 'var(--kf-chart-raw)' }} />
          raw
        </span>
        {data.some((d) => d.errors > 0) && (
          <span className="inline-flex items-center gap-1">
            <span style={{ color: 'var(--kf-error)' }}>×</span>
            errors
          </span>
        )}
      </div>
    </div>
  );
};
