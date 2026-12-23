import { SecondSample, TestResult, ThemeSpec } from '../types';

export function calculateConsistency(samples: SecondSample[]): number {
  if (samples.length < 2) return 100;
  const raws = samples.map((s) => s.raw).filter((v) => v >= 0);
  if (raws.length < 2) return 100;
  const mean = raws.reduce((a, b) => a + b, 0) / raws.length;
  if (mean <= 0) return 100;
  const variance = raws.reduce((sum, v) => sum + (v - mean) ** 2, 0) / raws.length;
  const sd = Math.sqrt(variance);
  const cov = sd / mean;
  // Matches Monkeytype's scaled consistency curve
  const mapped = Math.round(100 * (1 - Math.tanh(cov)));
  return Math.max(0, Math.min(100, mapped));
}

export function formatSessionDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(rem)}`;
}

export function formatShortDate(ts: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function getModeLabel(r: Pick<TestResult, 'mode' | 'modeValue'>): string {
  if (r.mode === 'time') return `time ${r.modeValue}`;
  if (r.mode === 'words') return `words ${r.modeValue}`;
  if (r.mode === 'quote') return 'quote';
  return 'zen';
}

export function getPersonalBestKey(r: Pick<TestResult, 'mode' | 'modeValue' | 'wordBank'>): string {
  return `${r.mode}:${r.modeValue}:${r.wordBank}`;
}

export function buildSmoothPath(points: Array<{ x: number; y: number }>, tension = 0.28): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function exportHistoryToCsv(results: TestResult[]): void {
  const header = ['date', 'mode', 'value', 'bank', 'wpm', 'raw', 'accuracy', 'consistency', 'correct', 'incorrect', 'extra', 'missed', 'seconds'];
  const rows = results.map((r) => [
    new Date(r.timestamp).toISOString(),
    r.mode,
    r.modeValue,
    r.wordBank,
    r.wpm,
    r.raw,
    r.acc,
    r.consistency,
    r.chars.correct,
    r.chars.incorrect,
    r.chars.extra,
    r.chars.missed,
    r.elapsedSeconds.toFixed(1),
  ].join(','));
  const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `keyflow-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadResultCardPng(result: TestResult, theme: ThemeSpec): void {
  const W = 1200;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base background
  ctx.fillStyle = theme.mesh.base;
  ctx.fillRect(0, 0, W, H);

  // Mesh glow approximation
  const drawGlow = (x: number, y: number, r: number, color: string, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  };
  drawGlow(W * 0.18, H * 0.1, 680, theme.swatches[1] || theme.vars.accent, theme.isDark ? 0.45 : 0.65);
  drawGlow(W * 0.88, H * 0.25, 620, theme.swatches[3] || theme.vars.accentSecondary, theme.isDark ? 0.42 : 0.55);

  // Brand mark
  ctx.fillStyle = theme.vars.text;
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Keyflow', 64, 72);

  // Big WPM & ACC
  ctx.fillStyle = theme.vars.muted;
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('wpm', 64, 175);
  ctx.fillStyle = theme.vars.chartWpm;
  ctx.font = '700 104px "JetBrains Mono", monospace';
  ctx.fillText(String(result.wpm), 60, 266);

  ctx.fillStyle = theme.vars.muted;
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('acc', 64, 336);
  ctx.fillStyle = theme.vars.chartWpm;
  ctx.font = '700 84px "JetBrains Mono", monospace';
  ctx.fillText(`${result.acc}%`, 60, 416);

  // Chart area
  const chartX = 330;
  const chartY = 148;
  const chartW = 806;
  const chartH = 280;

  const samples = result.timeline.length > 0 ? result.timeline : [{ second: 1, wpm: result.wpm, raw: result.raw, burst: result.burst, errors: 0 }];
  const maxVal = Math.max(40, ...samples.map((s) => Math.max(s.wpm, s.raw))) * 1.15;

  // Gridlines
  ctx.strokeStyle = theme.vars.border;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = chartY + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(chartX, gy);
    ctx.lineTo(chartX + chartW, gy);
    ctx.stroke();
  }

  const toX = (i: number) => chartX + (samples.length <= 1 ? chartW / 2 : (i / (samples.length - 1)) * chartW);
  const toY = (v: number) => chartY + chartH - (v / maxVal) * chartH;

  // Raw line
  ctx.strokeStyle = theme.vars.chartRaw;
  ctx.lineWidth = 3;
  ctx.beginPath();
  samples.forEach((s, i) => {
    if (i === 0) ctx.moveTo(toX(i), toY(s.raw));
    else ctx.lineTo(toX(i), toY(s.raw));
  });
  ctx.stroke();

  // WPM line
  ctx.strokeStyle = theme.vars.chartWpm;
  ctx.lineWidth = 4;
  ctx.beginPath();
  samples.forEach((s, i) => {
    if (i === 0) ctx.moveTo(toX(i), toY(s.wpm));
    else ctx.lineTo(toX(i), toY(s.wpm));
  });
  ctx.stroke();

  // Dots
  samples.forEach((s, i) => {
    ctx.fillStyle = theme.vars.chartWpm;
    ctx.beginPath();
    ctx.arc(toX(i), toY(s.wpm), 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bottom stat row
  const stats = [
    { label: 'test type', val: `${getModeLabel(result)} · ${result.wordBank}` },
    { label: 'raw', val: String(result.raw) },
    { label: 'characters', val: `${result.chars.correct}/${result.chars.incorrect}/${result.chars.extra}/${result.chars.missed}` },
    { label: 'consistency', val: `${result.consistency}%` },
    { label: 'time', val: `${Math.round(result.elapsedSeconds)}s` },
  ];
  const colW = (W - 128) / stats.length;
  stats.forEach((st, i) => {
    const x = 64 + i * colW;
    ctx.fillStyle = theme.vars.muted;
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(st.label, x, 520);
    ctx.fillStyle = theme.vars.accent;
    ctx.font = '600 28px "JetBrains Mono", monospace';
    ctx.fillText(st.val, x, 562);
  });

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `keyflow-${result.wpm}wpm-${result.acc}acc.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
