import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  AlignLeft,
  Rewind,
  ImageDown,
  Copy,
  Check,
  Play,
  Pause,
  X,
} from 'lucide-react';
import { TestResult, ThemeSpec } from '../types';
import {
  downloadResultCardPng,
  formatSessionDuration,
  getModeLabel,
} from '../utils/stats';
import { ResultsChart } from './ResultsChart';

interface ResultsViewProps {
  result: TestResult;
  theme: ThemeSpec;
  onNextTest: () => void;
  onRepeatTest: () => void;
  onPracticeMissed: (missedWords: string[]) => void;
  onCloseHistoryView?: () => void;
}

function useCountUp(target: number, duration = 520): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      // easeOutExpo
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  result,
  theme,
  onNextTest,
  onRepeatTest,
  onPracticeMissed,
  onCloseHistoryView,
}) => {
  const displayWpm = useCountUp(result.wpm, 520);
  const displayAcc = useCountUp(result.acc, 560);

  const [showWords, setShowWords] = useState(false);
  const [showReplay, setShowReplay] = useState(false);
  const [copied, setCopied] = useState(false);

  // Replay state
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2 | 4>(2);
  const [replayIndex, setReplayIndex] = useState(0);

  const missedWords = useMemo(() => {
    const set = new Set<string>();
    result.words.forEach((w) => {
      if (w.hadError && w.target.trim().length > 0) set.add(w.target);
    });
    return Array.from(set);
  }, [result.words]);

  useEffect(() => {
    if (!showReplay || !replayPlaying || result.replay.length === 0) return;
    if (replayIndex >= result.replay.length - 1) {
      setReplayPlaying(false);
      return;
    }
    const currT = result.replay[replayIndex]?.t ?? 0;
    const nextT = result.replay[replayIndex + 1]?.t ?? currT + 90;
    const delay = Math.max(12, Math.min(450, (nextT - currT) / replaySpeed));
    const id = window.setTimeout(() => setReplayIndex((prev) => prev + 1), delay);
    return () => window.clearTimeout(id);
  }, [replayIndex, replayPlaying, replaySpeed, result.replay, showReplay]);

  const replayText = useMemo(() => {
    if (!showReplay || result.replay.length === 0) return '';
    const tokens: string[] = [];
    let current = '';
    for (let i = 0; i <= Math.min(replayIndex, result.replay.length - 1); i++) {
      const ev = result.replay[i];
      if (ev.k === 'Space') {
        tokens.push(current);
        current = '';
      } else {
        current = ev.v;
      }
    }
    return [...tokens, current].join(' ');
  }, [replayIndex, result.replay, showReplay]);

  const handleCopy = async () => {
    const text = `Keyflow · ${result.wpm} WPM · ${result.acc}% acc · ${result.raw} raw · ${result.consistency}% consistency (${getModeLabel(result)}, ${result.wordBank})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="kf-view-enter mx-auto flex w-full max-w-[1120px] flex-col gap-9 px-5 py-6 sm:px-8">
      {onCloseHistoryView && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium" style={{ color: 'var(--kf-muted)' }}>
            Historical session summary
          </span>
          <button
            type="button"
            onClick={onCloseHistoryView}
            className="kf-focus inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--kf-surface)',
              border: '1px solid var(--kf-border)',
              color: 'var(--kf-text)',
            }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Back to stats
          </button>
        </div>
      )}

      {/* Main Monkeytype-inspired Hero Row: WPM & ACC Left + Smooth Dual-Line Spline Right */}
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[200px_1fr]">
        <div className="flex flex-row items-baseline gap-10 lg:flex-col lg:items-start lg:gap-4">
          <div>
            <div className="flex items-center gap-2 text-lg sm:text-xl font-medium" style={{ color: 'var(--kf-muted)' }}>
              <span>wpm</span>
              {result.isPersonalBest && (
                <span className="text-xs font-semibold" style={{ color: 'var(--kf-accent)' }}>
                  new best
                </span>
              )}
            </div>
            <div
              className="font-mono-kf text-6xl sm:text-7xl font-semibold leading-none tracking-tight"
              style={{ color: 'var(--kf-chart-wpm)' }}
            >
              {displayWpm}
            </div>
          </div>

          <div>
            <div className="text-lg sm:text-xl font-medium" style={{ color: 'var(--kf-muted)' }}>
              acc
            </div>
            <div
              className="font-mono-kf text-5xl sm:text-6xl font-semibold leading-none tracking-tight"
              style={{ color: 'var(--kf-chart-wpm)' }}
            >
              {displayAcc}%
            </div>
          </div>
        </div>

        <div className="w-full min-w-0">
          <ResultsChart timeline={result.timeline} />
        </div>
      </div>

      {/* Unboxed Bottom Stats Strip matching reference layout */}
      <div className="grid grid-cols-2 gap-x-8 gap-y-6 pt-2 sm:grid-cols-3 lg:grid-cols-5">
        <div>
          <div className="text-xs font-medium mb-1" style={{ color: 'var(--kf-muted)' }}>
            test type
          </div>
          <div className="font-mono-kf text-base font-medium leading-snug" style={{ color: 'var(--kf-chart-wpm)' }}>
            <div>{getModeLabel(result)}</div>
            <div>{result.wordBank}</div>
            {(result.punctuation || result.numbers) && (
              <div className="text-xs mt-0.5" style={{ color: 'var(--kf-muted)' }}>
                {[result.punctuation ? 'punctuation' : '', result.numbers ? 'numbers' : ''].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium mb-1" style={{ color: 'var(--kf-muted)' }}>
            raw
          </div>
          <div className="font-mono-kf text-3xl font-medium" style={{ color: 'var(--kf-chart-wpm)' }}>
            {result.raw}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium mb-1" style={{ color: 'var(--kf-muted)' }}>
            characters
          </div>
          <div
            className="font-mono-kf text-2xl sm:text-3xl font-medium"
            style={{ color: 'var(--kf-chart-wpm)' }}
            title="correct / incorrect / extra / missed"
          >
            {result.chars.correct}/{result.chars.incorrect}/{result.chars.extra}/{result.chars.missed}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium mb-1" style={{ color: 'var(--kf-muted)' }}>
            consistency
          </div>
          <div className="font-mono-kf text-3xl font-medium" style={{ color: 'var(--kf-chart-wpm)' }}>
            {result.consistency}%
          </div>
        </div>

        <div>
          <div className="text-xs font-medium mb-1" style={{ color: 'var(--kf-muted)' }}>
            time
          </div>
          <div className="font-mono-kf text-3xl font-medium leading-none" style={{ color: 'var(--kf-chart-wpm)' }}>
            {Math.round(result.elapsedSeconds)}s
          </div>
          <div className="font-mono-kf mt-1.5 text-[11px]" style={{ color: 'var(--kf-muted)' }}>
            {formatSessionDuration(result.elapsedSeconds)} session
          </div>
        </div>
      </div>

      {/* Interactive Action Bar matching screenshot */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 sm:gap-5">
        <button
          type="button"
          onClick={onNextTest}
          title="Next test"
          aria-label="Next test"
          className="kf-focus inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            backgroundColor: 'var(--kf-accent)',
            color: 'var(--kf-accent-ink)',
          }}
        >
          <ChevronRight className="h-4 w-4" />
          <span className="hidden sm:inline">Next test</span>
        </button>

        <button
          type="button"
          onClick={onRepeatTest}
          title="Repeat same words"
          aria-label="Repeat same words"
          className="kf-focus inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 cursor-pointer hover:opacity-100"
          style={{ color: 'var(--kf-muted)', backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)' }}
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => missedWords.length > 0 && onPracticeMissed(missedWords)}
          disabled={missedWords.length === 0}
          title={missedWords.length > 0 ? `Practice ${missedWords.length} missed words` : 'No missed words'}
          aria-label="Practice missed words"
          className="kf-focus inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 disabled:opacity-30 cursor-pointer"
          style={{ color: 'var(--kf-muted)', backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)' }}
        >
          <AlertTriangle className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setShowWords((v) => !v)}
          title="Toggle words history"
          aria-label="Toggle words history"
          className="kf-focus inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 cursor-pointer"
          style={{
            color: showWords ? 'var(--kf-accent)' : 'var(--kf-muted)',
            backgroundColor: 'var(--kf-surface)',
            border: showWords ? '1px solid var(--kf-accent)' : '1px solid var(--kf-border)',
          }}
        >
          <AlignLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setShowReplay((v) => {
              const next = !v;
              if (next) {
                setReplayIndex(0);
                setReplayPlaying(true);
              } else {
                setReplayPlaying(false);
              }
              return next;
            });
          }}
          disabled={result.replay.length === 0}
          title="Watch keystroke replay"
          aria-label="Watch keystroke replay"
          className="kf-focus inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 disabled:opacity-30 cursor-pointer"
          style={{
            color: showReplay ? 'var(--kf-accent)' : 'var(--kf-muted)',
            backgroundColor: 'var(--kf-surface)',
            border: showReplay ? '1px solid var(--kf-accent)' : '1px solid var(--kf-border)',
          }}
        >
          <Rewind className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => downloadResultCardPng(result, theme)}
          title="Download share card PNG"
          aria-label="Download share card PNG"
          className="kf-focus inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 cursor-pointer"
          style={{ color: 'var(--kf-muted)', backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)' }}
        >
          <ImageDown className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleCopy}
          title="Copy summary text"
          aria-label="Copy summary text"
          className="kf-focus inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 cursor-pointer"
          style={{
            color: copied ? 'var(--kf-accent)' : 'var(--kf-muted)',
            backgroundColor: 'var(--kf-surface)',
            border: '1px solid var(--kf-border)',
          }}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>

      {/* Expandable Keystroke Replay Panel */}
      {showReplay && result.replay.length > 0 && (
        <div
          className="kf-view-enter rounded-xl p-5"
          style={{
            backgroundColor: 'var(--kf-surface)',
            border: '1px solid var(--kf-border)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (replayIndex >= result.replay.length - 1) {
                    setReplayIndex(0);
                    setReplayPlaying(true);
                  } else {
                    setReplayPlaying((p) => !p);
                  }
                }}
                className="kf-focus inline-flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--kf-accent)', color: 'var(--kf-accent-ink)' }}
                aria-label={replayPlaying ? 'Pause replay' : 'Play replay'}
              >
                {replayPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <span className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>
                Keystroke replay
              </span>
              <span className="font-mono-kf text-xs" style={{ color: 'var(--kf-muted)' }}>
                {Math.min(replayIndex + 1, result.replay.length)}/{result.replay.length}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {([1, 2, 4] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setReplaySpeed(sp)}
                  className="kf-focus font-mono-kf rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
                  style={{
                    color: replaySpeed === sp ? 'var(--kf-accent-ink)' : 'var(--kf-muted)',
                    backgroundColor: replaySpeed === sp ? 'var(--kf-accent)' : 'transparent',
                  }}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={Math.max(0, result.replay.length - 1)}
            value={Math.min(replayIndex, Math.max(0, result.replay.length - 1))}
            onChange={(e) => {
              setReplayPlaying(false);
              setReplayIndex(Number(e.target.value));
            }}
            aria-label="Replay progress"
            className="mb-4 w-full cursor-pointer accent-current"
            style={{ color: 'var(--kf-accent)' }}
          />

          <div
            className="font-mono-kf min-h-[4rem] text-lg leading-relaxed break-words"
            style={{ color: 'var(--kf-text)' }}
          >
            {replayText}
            <span
              className="inline-block align-middle ml-0.5 kf-caret-blink"
              style={{ width: '2px', height: '1em', backgroundColor: 'var(--kf-caret)' }}
            />
          </div>
        </div>
      )}

      {/* Expandable Words History Breakdown */}
      {showWords && result.words.length > 0 && (
        <div
          className="kf-view-enter rounded-xl p-5"
          style={{
            backgroundColor: 'var(--kf-surface)',
            border: '1px solid var(--kf-border)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="mb-3 flex items-center justify-between text-xs" style={{ color: 'var(--kf-muted)' }}>
            <span>Word history · {result.words.length} words</span>
            <span>{missedWords.length} with errors</span>
          </div>
          <div className="font-mono-kf flex flex-wrap gap-x-4 gap-y-2 text-base">
            {result.words.map((w, i) => (
              <span
                key={`${w.target}-${i}`}
                title={w.typed !== w.target ? `typed: ${w.typed || '(empty)'}` : w.hadError ? 'corrected mistake' : 'exact'}
                style={{
                  color: !w.correct
                    ? 'var(--kf-error)'
                    : w.hadError
                      ? 'var(--kf-accent-secondary)'
                      : 'var(--kf-text)',
                  textDecoration: !w.correct ? 'underline' : 'none',
                  textUnderlineOffset: '4px',
                }}
              >
                {w.target}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Quiet bottom shortcut hints matching screenshot */}
      <div
        className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2 text-xs"
        style={{ color: 'var(--kf-muted)' }}
      >
        <span className="inline-flex items-center gap-1.5">
          <kbd
            className="font-mono-kf rounded px-1.5 py-0.5 text-[11px]"
            style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)', color: 'var(--kf-text)' }}
          >
            tab
          </kbd>
          <span>+</span>
          <kbd
            className="font-mono-kf rounded px-1.5 py-0.5 text-[11px]"
            style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)', color: 'var(--kf-text)' }}
          >
            enter
          </kbd>
          <span className="ml-0.5">restart test</span>
        </span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1.5">
          <kbd
            className="font-mono-kf rounded px-1.5 py-0.5 text-[11px]"
            style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)', color: 'var(--kf-text)' }}
          >
            esc
          </kbd>
          <span>command line</span>
        </span>
      </div>
    </div>
  );
};
