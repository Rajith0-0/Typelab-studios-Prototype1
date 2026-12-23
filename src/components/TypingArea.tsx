import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, MousePointerClick, Check } from 'lucide-react';
import {
  KeystrokeEvent,
  SecondSample,
  TestResult,
  TypingSettings,
  WordResult,
} from '../types';
import { generateWords, pickRandomQuote } from '../data/wordBanks';
import { soundEngine } from '../utils/soundEngine';
import { calculateConsistency } from '../utils/stats';

interface TypingAreaProps {
  settings: TypingSettings;
  runKey: number;
  customWords?: string[] | null;
  onComplete: (result: TestResult) => void;
  onRestart: () => void;
  onActiveChange: (active: boolean) => void;
}

interface WordItemProps {
  word: string;
  typed: string;
  isCurrent: boolean;
  isPast: boolean;
  wordIndex: number;
  blindMode: boolean;
  shake: boolean;
}

const WordItem: React.FC<WordItemProps> = React.memo(
  ({ word, typed, isCurrent, isPast, wordIndex, blindMode, shake }) => {
    const hasMistake = isPast && typed !== word;
    const extras = typed.length > word.length ? typed.slice(word.length) : '';

    return (
      <span
        data-word-idx={wordIndex}
        className={`relative inline-flex select-none whitespace-nowrap ${shake ? 'kf-word-shake' : ''}`}
        style={{
          marginRight: '0.58em',
          marginBottom: '0.32em',
          borderBottom:
            hasMistake && !blindMode
              ? '2px solid color-mix(in srgb, var(--kf-error) 78%, transparent)'
              : '2px solid transparent',
          paddingBottom: '2px',
        }}
      >
        {word.split('').map((ch, i) => {
          const isTyped = i < typed.length;
          const isMatch = isTyped && typed[i] === ch;
          let color = 'var(--kf-text-untyped)';
          if (isTyped) {
            if (isMatch || blindMode) {
              color = 'var(--kf-text-typed)';
            } else {
              color = 'var(--kf-error)';
            }
          }
          return (
            <span
              key={i}
              data-letter={`${wordIndex}-${i}`}
              className="inline-block"
              style={{
                color,
                opacity: isCurrent && !isTyped ? 0.62 : 1,
              }}
            >
              {ch}
            </span>
          );
        })}
        {extras.split('').map((ch, i) => (
          <span
            key={`extra-${i}`}
            data-letter={`${wordIndex}-${word.length + i}`}
            className="inline-block kf-char-pop"
            style={{
              color: blindMode ? 'var(--kf-text-typed)' : 'var(--kf-error-extra)',
            }}
          >
            {ch}
          </span>
        ))}
        {/* Anchor for caret placed at end of word */}
        <span
          data-letter={`${wordIndex}-${Math.max(word.length, typed.length)}`}
          className="inline-block w-0"
          aria-hidden="true"
        />
      </span>
    );
  },
);
WordItem.displayName = 'WordItem';

export const TypingArea: React.FC<TypingAreaProps> = ({
  settings,
  runKey,
  customWords = null,
  onComplete,
  onRestart,
  onActiveChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const wordsContainerRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Pure GPU-composited glide state (zero per-frame width/height layout writes!)
  const caretTargetRef = useRef({ x: 0, y: 0, w: 2.5, h: 30, ready: false });
  const caretCurrentRef = useRef({ x: 0, y: 0, w: 2.5, h: 30 });
  const appliedSizeRef = useRef({ w: 0, h: 0 });
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const progressCurrentRef = useRef(0);
  const springRafRef = useRef<number | null>(null);
  const smoothCaretRef = useRef(settings.smoothCaret);
  const reducedMotionRef = useRef(false);

  const [words, setWords] = useState<string[]>([]);
  const [quoteAuthor, setQuoteAuthor] = useState<string | undefined>(undefined);
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentInput, setCurrentInput] = useState('');
  const [zenTokens, setZenTokens] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(true);
  const [isStarted, setIsStarted] = useState(false);
  const [remaining, setRemaining] = useState(settings.duration);
  const [liveWpm, setLiveWpm] = useState(0);
  const [shakeWordIdx, setShakeWordIdx] = useState<number | null>(null);
  const [tabArmed, setTabArmed] = useState(false);

  // High-precision telemetry refs (no render churn!)
  const startTimeRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const timelineRef = useRef<SecondSample[]>([]);
  const replayRef = useRef<KeystrokeEvent[]>([]);
  const rawKeystrokesRef = useRef(0);
  const correctKeystrokesRef = useRef(0);
  const errorKeystrokesRef = useRef(0);
  const secondErrorsRef = useRef(0);
  const lastSecCharsRef = useRef(0);
  const lastTickSecRef = useRef(0);
  const typedWordsRef = useRef<string[]>([]);
  const currentIdxRef = useRef(0);
  const currentInputRef = useRef('');
  const wordsRef = useRef<string[]>([]);
  const wordHadErrorRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    smoothCaretRef.current = settings.smoothCaret;
  }, [settings.smoothCaret]);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  const initRun = useCallback(() => {
    finishedRef.current = false;
    startTimeRef.current = null;
    timelineRef.current = [];
    replayRef.current = [];
    rawKeystrokesRef.current = 0;
    correctKeystrokesRef.current = 0;
    errorKeystrokesRef.current = 0;
    secondErrorsRef.current = 0;
    lastSecCharsRef.current = 0;
    lastTickSecRef.current = 0;
    wordHadErrorRef.current = new Set();

    let nextWords: string[] = [];
    let author: string | undefined;

    if (customWords && customWords.length > 0) {
      nextWords = [...customWords];
    } else if (settings.mode === 'quote') {
      const q = pickRandomQuote();
      nextWords = q.text.split(' ');
      author = q.author;
    } else if (settings.mode === 'words') {
      nextWords = generateWords(
        settings.wordCount,
        settings.wordBank,
        settings.punctuation,
        settings.numbers,
      );
    } else if (settings.mode === 'zen') {
      nextWords = [];
    } else {
      const initialCount = Math.max(85, Math.ceil(settings.duration * 3.2));
      nextWords = generateWords(
        initialCount,
        settings.wordBank,
        settings.punctuation,
        settings.numbers,
      );
    }

    wordsRef.current = nextWords;
    typedWordsRef.current = [];
    currentIdxRef.current = 0;
    currentInputRef.current = '';

    setWords(nextWords);
    setQuoteAuthor(author);
    setTypedWords([]);
    setCurrentIdx(0);
    setCurrentInput('');
    setZenTokens([]);
    setIsStarted(false);
    setRemaining(settings.duration);
    setLiveWpm(0);
    setShakeWordIdx(null);
    setTabArmed(false);
    caretTargetRef.current.ready = false;
    appliedSizeRef.current = { w: 0, h: 0 };
    scrollTargetRef.current = 0;
    scrollCurrentRef.current = 0;
    progressCurrentRef.current = 0;
    if (wordsContainerRef.current) {
      wordsContainerRef.current.style.transform = 'translate3d(0, 0px, 0)';
    }
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
    }
    onActiveChange(false);

    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }, [
    customWords,
    settings.mode,
    settings.duration,
    settings.wordCount,
    settings.wordBank,
    settings.punctuation,
    settings.numbers,
    onActiveChange,
  ]);

  useEffect(() => {
    initRun();
  }, [initRun, runKey]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (finishedRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 || e.key === 'Backspace') {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  const computeCharStats = useCallback(() => {
    let correct = 0;
    let incorrect = 0;
    let extra = 0;
    let missed = 0;

    const allTarget = wordsRef.current;
    const allTyped = [...typedWordsRef.current];
    const activeIdx = currentIdxRef.current;
    const activeVal = currentInputRef.current;

    if (settings.mode === 'zen') {
      const len = allTyped.join(' ').length + activeVal.length + (allTyped.length > 0 ? 1 : 0);
      return {
        correct: Math.max(0, len),
        incorrect: 0,
        extra: 0,
        missed: 0,
      };
    }

    for (let i = 0; i <= activeIdx && i < allTarget.length; i++) {
      const target = allTarget[i];
      const typed = i === activeIdx ? activeVal : (allTyped[i] ?? '');
      const isLastPartial = i === activeIdx && typed.length < target.length;

      for (let c = 0; c < Math.min(target.length, typed.length); c++) {
        if (typed[c] === target[c]) correct++;
        else incorrect++;
      }
      if (typed.length > target.length) {
        extra += typed.length - target.length;
      } else if (!isLastPartial && typed.length < target.length) {
        missed += target.length - typed.length;
      }
      // Count space after completed word
      if (i < activeIdx && typed === target) {
        correct++;
      }
    }

    return { correct, incorrect, extra, missed };
  }, [settings.mode]);

  const finishTest = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onActiveChange(false);

    const now = performance.now();
    const start = startTimeRef.current ?? now - 1000;
    const elapsedSec = Math.max(
      settings.mode === 'time' ? settings.duration : (now - start) / 1000,
      1,
    );

    const chars = computeCharStats();
    const totalTyped = rawKeystrokesRef.current;
    const wpm = Math.max(0, Math.round((chars.correct / 5) / (elapsedSec / 60)));
    const raw = Math.max(wpm, Math.round((totalTyped / 5) / (elapsedSec / 60)));
    const accBase = correctKeystrokesRef.current + errorKeystrokesRef.current;
    const acc =
      settings.mode === 'zen'
        ? 100
        : accBase === 0
          ? 100
          : Math.max(0, Math.min(100, Math.round((correctKeystrokesRef.current / accBase) * 100)));

    // Ensure final second sample exists
    const finalSec = Math.max(1, Math.round(elapsedSec));
    if (timelineRef.current.length === 0 || timelineRef.current[timelineRef.current.length - 1].second < finalSec) {
      const burstChars = Math.max(0, totalTyped - lastSecCharsRef.current);
      const burst = Math.round((burstChars / 5) * 60);
      timelineRef.current.push({
        second: finalSec,
        wpm,
        raw,
        burst: Math.max(raw, burst),
        errors: secondErrorsRef.current,
      });
    }

    const timeline = timelineRef.current;
    const consistency = calculateConsistency(timeline);
    const peakBurst = Math.max(raw, ...timeline.map((s) => s.burst));

    const wordResults: WordResult[] = [];
    if (settings.mode === 'zen') {
      const allZen = [...typedWordsRef.current, ...(currentInputRef.current ? [currentInputRef.current] : [])];
      allZen.forEach((t) => {
        wordResults.push({ target: t, typed: t, correct: true, hadError: false, extra: 0, missed: 0 });
      });
    } else {
      for (let i = 0; i <= currentIdxRef.current && i < wordsRef.current.length; i++) {
        const target = wordsRef.current[i];
        const typed = i === currentIdxRef.current ? currentInputRef.current : (typedWordsRef.current[i] ?? '');
        if (i === currentIdxRef.current && typed.length === 0) continue;
        wordResults.push({
          target,
          typed,
          correct: typed === target,
          hadError: wordHadErrorRef.current.has(i) || typed !== target,
          extra: Math.max(0, typed.length - target.length),
          missed: Math.max(0, target.length - typed.length),
        });
      }
    }

    soundEngine.playFinish(settings.soundPack, settings.soundVolume);

    const result: TestResult = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      mode: settings.mode,
      modeValue:
        settings.mode === 'time'
          ? settings.duration
          : settings.mode === 'words'
            ? wordsRef.current.length
            : settings.mode === 'quote'
              ? wordsRef.current.length
              : wordResults.length,
      wordBank: settings.wordBank,
      punctuation: settings.punctuation,
      numbers: settings.numbers,
      wpm,
      raw,
      acc,
      consistency,
      burst: peakBurst,
      elapsedSeconds: elapsedSec,
      chars,
      timeline,
      words: wordResults,
      replay: replayRef.current.slice(0, 600),
      quoteAuthor,
    };

    onComplete(result);
  }, [computeCharStats, onActiveChange, onComplete, quoteAuthor, settings.duration, settings.mode, settings.soundPack, settings.soundVolume, settings.wordBank, settings.punctuation, settings.numbers]);

  // High-precision timer loop for time mode & live per-second telemetry
  useEffect(() => {
    if (!isStarted || finishedRef.current) return;

    const id = window.setInterval(() => {
      if (finishedRef.current || startTimeRef.current === null) return;
      const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
      const wholeSec = Math.floor(elapsedSec);

      const chars = computeCharStats();
      if (elapsedSec > 0.35) {
        const curWpm = Math.max(0, Math.round((chars.correct / 5) / (elapsedSec / 60)));
        setLiveWpm(curWpm);
      }

      if (wholeSec > lastTickSecRef.current && wholeSec >= 1) {
        lastTickSecRef.current = wholeSec;
        const totalChars = rawKeystrokesRef.current;
        const deltaChars = Math.max(0, totalChars - lastSecCharsRef.current);
        lastSecCharsRef.current = totalChars;

        const cumWpm = Math.max(0, Math.round((chars.correct / 5) / (wholeSec / 60)));
        const cumRaw = Math.max(cumWpm, Math.round((totalChars / 5) / (wholeSec / 60)));
        const burst = Math.round((deltaChars / 5) * 60);

        timelineRef.current.push({
          second: wholeSec,
          wpm: cumWpm,
          raw: Math.max(0, burst),
          burst: Math.max(cumRaw, burst),
          errors: secondErrorsRef.current,
        });
        secondErrorsRef.current = 0;
      }

      if (settings.mode === 'time') {
        const left = Math.max(0, settings.duration - elapsedSec);
        setRemaining(Math.ceil(left));
        if (left <= 0) {
          finishTest();
        }
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [computeCharStats, finishTest, isStarted, settings.duration, settings.mode]);

  // Closed-form exponential glide loop (exact Monkeytype buttery letter-to-letter feel at ANY refresh rate: 60Hz, 90Hz, 120Hz, 144Hz!)
  useEffect(() => {
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const caretEl = caretRef.current;
      const containerEl = wordsContainerRef.current;

      // 1. Caret glide — pure translate3d(), zero overshoot, zero scale distortion, zero layout writes!
      const target = caretTargetRef.current;
      const curr = caretCurrentRef.current;

      if (caretEl && target.ready) {
        // Only write width/height if actually changed (avoids layout recalculation on every frame!)
        if (
          Math.abs(target.w - appliedSizeRef.current.w) > 0.25 ||
          Math.abs(target.h - appliedSizeRef.current.h) > 0.25
        ) {
          appliedSizeRef.current = { w: target.w, h: target.h };
          caretEl.style.width = `${target.w.toFixed(1)}px`;
          caretEl.style.height = `${target.h.toFixed(1)}px`;
        }

        if (!smoothCaretRef.current || reducedMotionRef.current) {
          if (curr.x !== target.x || curr.y !== target.y) {
            curr.x = target.x;
            curr.y = target.y;
            caretEl.style.transform = `translate3d(${curr.x.toFixed(2)}px, ${curr.y.toFixed(2)}px, 0)`;
          }
        } else {
          const prevX = curr.x;
          const prevY = curr.y;

          // Frame-rate-independent exponential smoothing tuned to match Monkeytype's silky glide:
          // Smooth horizontal sweep (~110-130ms settle) and gentle vertical wrap
          const alphaX = 1 - Math.exp(-16.5 * dt);
          const alphaY = 1 - Math.exp(-18 * dt);

          curr.x += (target.x - curr.x) * alphaX;
          curr.y += (target.y - curr.y) * alphaY;

          if (Math.abs(target.x - curr.x) < 0.05) curr.x = target.x;
          if (Math.abs(target.y - curr.y) < 0.05) curr.y = target.y;

          if (Math.abs(curr.x - prevX) > 0.01 || Math.abs(curr.y - prevY) > 0.01) {
            caretEl.style.transform = `translate3d(${curr.x.toFixed(2)}px, ${curr.y.toFixed(2)}px, 0)`;
          }
        }
      }

      // 2. Smooth vertical scroll glide (pure translate3d(), decoupled from caret measurement!)
      if (containerEl) {
        const sTarget = scrollTargetRef.current;
        const prevScroll = scrollCurrentRef.current;
        let sCurr = prevScroll;
        if (reducedMotionRef.current) {
          sCurr = sTarget;
        } else {
          const sAlpha = 1 - Math.exp(-12 * dt);
          sCurr += (sTarget - sCurr) * sAlpha;
          if (Math.abs(sTarget - sCurr) < 0.08) sCurr = sTarget;
        }
        if (Math.abs(sCurr - prevScroll) > 0.01) {
          containerEl.style.transform = `translate3d(0, ${(-sCurr).toFixed(2)}px, 0)`;
          scrollCurrentRef.current = sCurr;
        }
      }

      // 3. Continuous progress bar (pure GPU scaleX!)
      const pBar = progressBarRef.current;
      if (pBar && startTimeRef.current !== null && !finishedRef.current) {
        let targetFrac = progressCurrentRef.current;
        if (settings.mode === 'time') {
          const elapsed = (now - startTimeRef.current) / 1000;
          targetFrac = Math.max(0, Math.min(1, elapsed / settings.duration));
        } else if ((settings.mode === 'words' || settings.mode === 'quote') && wordsRef.current.length > 0) {
          targetFrac = Math.max(0, Math.min(1, currentIdxRef.current / wordsRef.current.length));
        }
        const pLerp = settings.mode === 'time' ? 1 : 1 - Math.exp(-14 * dt);
        progressCurrentRef.current += (targetFrac - progressCurrentRef.current) * pLerp;
        pBar.style.transform = `scaleX(${progressCurrentRef.current.toFixed(4)})`;
      }

      springRafRef.current = requestAnimationFrame(step);
    };

    springRafRef.current = requestAnimationFrame(step);
    return () => {
      if (springRafRef.current !== null) cancelAnimationFrame(springRafRef.current);
    };
  }, [settings.duration, settings.mode]);

  // Measure target caret position using transform-invariant offsetLeft/offsetTop coordinates (no getComputedStyle!)
  const measureCaretTarget = useCallback(() => {
    if (settings.mode === 'zen') return;
    const container = wordsContainerRef.current;
    const caret = caretRef.current;
    if (!container || !caret) return;

    const wordEl = container.querySelector<HTMLElement>(`[data-word-idx="${currentIdx}"]`);
    if (!wordEl) return;

    const targetWord = words[currentIdx] ?? '';
    const charPos = currentInput.length;
    let letterEl = wordEl.querySelector<HTMLElement>(`[data-letter="${currentIdx}-${charPos}"]`);
    if (!letterEl) {
      letterEl = wordEl.querySelector<HTMLElement>(
        `[data-letter="${currentIdx}-${Math.max(targetWord.length, currentInput.length)}"]`,
      );
    }
    if (!letterEl) return;

    const rawX = wordEl.offsetLeft + letterEl.offsetLeft;
    const rawY = wordEl.offsetTop + letterEl.offsetTop;
    const letterW = Math.max(12, letterEl.offsetWidth || 14);
    const letterH = Math.max(22, letterEl.offsetHeight || 28);

    // Keep active line comfortably anchored on row 2 without getComputedStyle reflow
    const rowStep = Math.round(wordEl.offsetHeight * 1.18);
    scrollTargetRef.current = wordEl.offsetTop > rowStep * 1.25 ? wordEl.offsetTop - rowStep : 0;

    let tx = rawX;
    let ty = rawY;
    let tw = 2.5;
    let th = Math.round(letterH * 0.88);

    if (settings.caretStyle === 'block') {
      tw = Math.round(letterW);
      th = Math.round(letterH * 0.94);
      ty = rawY + letterH * 0.03;
    } else if (settings.caretStyle === 'underline') {
      tw = Math.round(letterW);
      th = 3;
      ty = rawY + letterH - 3;
    } else {
      tx = rawX - 1.5;
      ty = rawY + letterH * 0.06;
    }

    const wasReady = caretTargetRef.current.ready;
    caretTargetRef.current = { x: tx, y: ty, w: tw, h: th, ready: true };

    // On initial placement (new test / resize), snap cleanly without fly-in
    if (!wasReady) {
      caretCurrentRef.current = { x: tx, y: ty, w: tw, h: th };
      appliedSizeRef.current = { w: tw, h: th };
      caret.style.width = `${tw.toFixed(1)}px`;
      caret.style.height = `${th.toFixed(1)}px`;
      caret.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }
  }, [words, currentIdx, currentInput, settings.caretStyle, settings.mode]);

  useLayoutEffect(() => {
    measureCaretTarget();
  }, [measureCaretTarget, settings.fontSize, settings.typingFont]);

  // Re-measure cleanly on window resize or font load
  useEffect(() => {
    const handleResize = () => {
      caretTargetRef.current.ready = false;
      measureCaretTarget();
    };
    window.addEventListener('resize', handleResize);
    document.fonts?.ready.then(handleResize).catch(() => {});
    return () => window.removeEventListener('resize', handleResize);
  }, [measureCaretTarget]);

  // Append extra words smoothly when approaching end in timed mode
  const maybeAppendWords = useCallback(
    (nextIdx: number) => {
      if (settings.mode !== 'time') return;
      if (wordsRef.current.length - nextIdx < 35) {
        const more = generateWords(50, settings.wordBank, settings.punctuation, settings.numbers);
        const merged = [...wordsRef.current, ...more];
        wordsRef.current = merged;
        setWords(merged);
      }
    },
    [settings.mode, settings.wordBank, settings.punctuation, settings.numbers],
  );

  const startIfNeeded = () => {
    if (startTimeRef.current === null) {
      startTimeRef.current = performance.now();
      setIsStarted(true);
      onActiveChange(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (finishedRef.current) return;

    // Tab + Enter quick restart
    if (e.key === 'Tab') {
      e.preventDefault();
      setTabArmed(true);
      window.setTimeout(() => setTabArmed(false), 1800);
      return;
    }
    if (e.key === 'Enter' && tabArmed) {
      e.preventDefault();
      onRestart();
      return;
    }
    if (e.key === 'Enter' && (e.shiftKey || settings.mode === 'zen') && isStarted) {
      e.preventDefault();
      finishTest();
      return;
    }

    if (e.key === 'Escape' || (e.key.toLowerCase() === 'p' && (e.ctrlKey || e.metaKey) && e.shiftKey)) {
      return; // handled globally for command palette
    }

    if (e.key === 'Backspace' && (e.ctrlKey || e.metaKey || e.altKey)) {
      e.preventDefault();
      if (settings.confidenceMode) return;
      startIfNeeded();
      if (currentInputRef.current.length > 0) {
        currentInputRef.current = '';
        setCurrentInput('');
      } else if (currentIdxRef.current > 0) {
        const prevIdx = currentIdxRef.current - 1;
        const prevTyped = typedWordsRef.current[prevIdx] ?? '';
        const prevTarget = wordsRef.current[prevIdx] ?? '';
        if (prevTyped !== prevTarget || settings.mode === 'zen') {
          currentIdxRef.current = prevIdx;
          currentInputRef.current = prevTyped;
          typedWordsRef.current = typedWordsRef.current.slice(0, prevIdx);
          setCurrentIdx(prevIdx);
          setCurrentInput(prevTyped);
          setTypedWords(typedWordsRef.current);
        }
      }
      replayRef.current.push({
        t: performance.now() - (startTimeRef.current ?? performance.now()),
        k: 'CtrlBackspace',
        w: currentIdxRef.current,
        v: currentInputRef.current,
        err: false,
      });
      soundEngine.playKey(settings.soundPack, settings.soundVolume);
      return;
    }

    if (e.key === 'Backspace') {
      if (settings.confidenceMode) {
        e.preventDefault();
        return;
      }
      if (currentInputRef.current.length === 0 && currentIdxRef.current > 0) {
        const prevIdx = currentIdxRef.current - 1;
        const prevTyped = typedWordsRef.current[prevIdx] ?? '';
        const prevTarget = wordsRef.current[prevIdx] ?? '';
        if (prevTyped !== prevTarget) {
          e.preventDefault();
          currentIdxRef.current = prevIdx;
          currentInputRef.current = prevTyped;
          typedWordsRef.current = typedWordsRef.current.slice(0, prevIdx);
          setCurrentIdx(prevIdx);
          setCurrentInput(prevTyped);
          setTypedWords(typedWordsRef.current);
          soundEngine.playKey(settings.soundPack, settings.soundVolume);
        }
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (finishedRef.current) return;
    const rawVal = e.target.value;

    // Handle Space submission
    if (rawVal.endsWith(' ')) {
      const submitted = rawVal.slice(0, -1);
      if (submitted.length === 0 && currentInputRef.current.length === 0) return;

      startIfNeeded();

      if (settings.mode === 'zen') {
        const nextTyped = [...typedWordsRef.current, submitted];
        typedWordsRef.current = nextTyped;
        currentIdxRef.current = nextTyped.length;
        currentInputRef.current = '';
        rawKeystrokesRef.current += 1;
        correctKeystrokesRef.current += 1;
        setTypedWords(nextTyped);
        setZenTokens(nextTyped);
        setCurrentIdx(nextTyped.length);
        setCurrentInput('');
        soundEngine.playKey(settings.soundPack, settings.soundVolume, false, true);
        return;
      }

      const target = wordsRef.current[currentIdxRef.current] ?? '';
      if (settings.stopOnError && submitted !== target) {
        setShakeWordIdx(currentIdxRef.current);
        window.setTimeout(() => setShakeWordIdx(null), 150);
        soundEngine.playKey(settings.soundPack, settings.soundVolume, true, true);
        return;
      }

      const isWordCorrect = submitted === target;
      rawKeystrokesRef.current += 1;
      if (isWordCorrect) {
        correctKeystrokesRef.current += 1;
      } else {
        errorKeystrokesRef.current += 1;
        secondErrorsRef.current += 1;
        wordHadErrorRef.current.add(currentIdxRef.current);
      }

      const nextTyped = [...typedWordsRef.current, submitted];
      typedWordsRef.current = nextTyped;
      const nextIdx = currentIdxRef.current + 1;
      currentIdxRef.current = nextIdx;
      currentInputRef.current = '';

      replayRef.current.push({
        t: performance.now() - (startTimeRef.current ?? performance.now()),
        k: 'Space',
        w: nextIdx,
        v: '',
        err: !isWordCorrect,
      });

      soundEngine.playKey(settings.soundPack, settings.soundVolume, !isWordCorrect, true);
      setTypedWords(nextTyped);
      setCurrentIdx(nextIdx);
      setCurrentInput('');

      if ((settings.mode === 'words' || settings.mode === 'quote') && nextIdx >= wordsRef.current.length) {
        finishTest();
      } else {
        maybeAppendWords(nextIdx);
      }
      return;
    }

    startIfNeeded();

    const prev = currentInputRef.current;
    // Cap extra characters per word to keep layout pristine
    const target = wordsRef.current[currentIdxRef.current] ?? '';
    const maxLen = settings.mode === 'zen' ? 32 : target.length + 10;
    const nextVal = rawVal.slice(0, maxLen);

    if (nextVal.length > prev.length) {
      const ch = nextVal[nextVal.length - 1];
      const charIdx = nextVal.length - 1;
      const isMatch = settings.mode === 'zen' ? true : ch === target[charIdx];

      if (settings.stopOnError && !isMatch) {
        errorKeystrokesRef.current += 1;
        secondErrorsRef.current += 1;
        wordHadErrorRef.current.add(currentIdxRef.current);
        setShakeWordIdx(currentIdxRef.current);
        window.setTimeout(() => setShakeWordIdx(null), 150);
        soundEngine.playKey(settings.soundPack, settings.soundVolume, true);
        return;
      }

      rawKeystrokesRef.current += 1;
      if (isMatch) {
        correctKeystrokesRef.current += 1;
      } else {
        errorKeystrokesRef.current += 1;
        secondErrorsRef.current += 1;
        wordHadErrorRef.current.add(currentIdxRef.current);
      }

      replayRef.current.push({
        t: performance.now() - (startTimeRef.current ?? performance.now()),
        k: ch,
        w: currentIdxRef.current,
        v: nextVal,
        err: !isMatch,
      });

      soundEngine.playKey(settings.soundPack, settings.soundVolume, !isMatch);

      // Auto-complete exact final word in words/quote mode!
      if (
        (settings.mode === 'words' || settings.mode === 'quote') &&
        currentIdxRef.current === wordsRef.current.length - 1 &&
        nextVal === target
      ) {
        currentInputRef.current = nextVal;
        setCurrentInput(nextVal);
        finishTest();
        return;
      }
    } else if (nextVal.length < prev.length) {
      soundEngine.playKey(settings.soundPack, settings.soundVolume, false);
      replayRef.current.push({
        t: performance.now() - (startTimeRef.current ?? performance.now()),
        k: 'Backspace',
        w: currentIdxRef.current,
        v: nextVal,
        err: false,
      });
    }

    currentInputRef.current = nextVal;
    setCurrentInput(nextVal);
  };

  const typingFontFamily = useMemo(() => {
    if (settings.typingFont === 'display') return 'var(--kf-font-display)';
    if (settings.typingFont === 'sans') return 'var(--kf-font-ui)';
    return 'var(--kf-font-mono)';
  }, [settings.typingFont]);

  const fontSizeClass =
    settings.fontSize === 'sm'
      ? 'text-[1.45rem] sm:text-[1.7rem] leading-[1.75]'
      : settings.fontSize === 'lg'
        ? 'text-[1.9rem] sm:text-[2.35rem] leading-[1.68]'
        : 'text-[1.65rem] sm:text-[2rem] leading-[1.72]';

  const progressText =
    settings.mode === 'time'
      ? String(remaining)
      : settings.mode === 'zen'
        ? `${zenTokens.length + (currentInput ? 1 : 0)}`
        : `${Math.min(currentIdx + 1, words.length)}/${words.length}`;

  return (
    <div
      className="relative mx-auto flex w-full max-w-[1020px] flex-col items-center justify-center px-5 sm:px-8"
      onClick={() => inputRef.current?.focus({ preventScroll: true })}
    >
      {/* Hidden input handles physical + mobile soft keyboards seamlessly */}
      <input
        ref={inputRef}
        type="text"
        value={currentInput}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Typing input area"
        className="sr-only"
      />

      {/* Minimal Live Counter Header */}
      <div className="mb-4 flex w-full items-baseline justify-between gap-6">
        <div className="flex items-baseline gap-6">
          <span
            className="font-mono-kf text-2xl sm:text-3xl font-semibold transition-opacity duration-200"
            style={{
              color: 'var(--kf-accent)',
              opacity: isStarted ? 1 : 0.72,
            }}
          >
            {progressText}
          </span>
          {settings.showLiveWpm && isStarted && (
            <span
              className="font-mono-kf text-lg sm:text-xl font-medium kf-view-enter"
              style={{ color: 'var(--kf-muted)' }}
            >
              {liveWpm} <span className="text-xs">wpm</span>
            </span>
          )}
        </div>

        {quoteAuthor && (
          <span className="text-xs truncate max-w-[240px]" style={{ color: 'var(--kf-muted)' }}>
            {quoteAuthor}
          </span>
        )}
        {customWords && (
          <span className="text-xs font-medium" style={{ color: 'var(--kf-accent-secondary)' }}>
            Practice drill · {customWords.length} words
          </span>
        )}
        {settings.mode === 'zen' && isStarted && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finishTest();
            }}
            className="kf-focus inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--kf-accent)',
              color: 'var(--kf-accent-ink)',
            }}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Finish
          </button>
        )}
      </div>

      {/* Razor-thin continuous progress bar (GPU scaleX at 60/120fps) */}
      {settings.mode !== 'zen' && (
        <div
          aria-hidden="true"
          className="mb-2 h-[2px] w-full overflow-hidden rounded-full"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--kf-text) 10%, transparent)',
            opacity: isStarted ? 1 : 0.35,
            transition: 'opacity 250ms ease',
          }}
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left rounded-full"
            style={{
              backgroundColor: 'var(--kf-accent)',
              transform: 'scaleX(0)',
              willChange: 'transform',
            }}
          />
        </div>
      )}

      {/* Main Typing Viewport (zero offscreen mask-image pass for locked 60-144fps!) */}
      <div
        className="relative w-full overflow-hidden rounded-xl py-2 cursor-text"
        style={{
          height: settings.fontSize === 'lg' ? '14.2rem' : settings.fontSize === 'sm' ? '11.2rem' : '12.6rem',
          transition: 'opacity 180ms ease, filter 180ms ease',
        }}
      >
        {settings.mode === 'zen' ? (
          <div
            className={`${fontSizeClass} h-full overflow-y-auto kf-scroll whitespace-pre-wrap break-words`}
            style={{
              fontFamily: typingFontFamily,
              color: 'var(--kf-text-typed)',
            }}
          >
            {zenTokens.join(' ')}
            {zenTokens.length > 0 ? ' ' : ''}
            <span>{currentInput}</span>
            <span
              className="inline-block align-middle ml-0.5 kf-caret-blink"
              style={{
                width: '2.5px',
                height: '0.95em',
                backgroundColor: 'var(--kf-caret)',
              }}
            />
            {zenTokens.length === 0 && !currentInput && (
              <span style={{ color: 'var(--kf-text-untyped)' }}>
                Start typing freely. Press Shift + Enter when finished.
              </span>
            )}
          </div>
        ) : (
          <div
            className="relative h-full w-full"
            style={{
              filter: !isFocused ? 'blur(5px)' : 'none',
              opacity: !isFocused ? 0.35 : 1,
              transition: 'filter 200ms ease, opacity 200ms ease',
            }}
          >
            <div
              ref={wordsContainerRef}
              className={`relative flex flex-wrap items-start ${fontSizeClass}`}
              style={{
                fontFamily: typingFontFamily,
                transform: 'translate3d(0, 0px, 0)',
                willChange: 'transform',
              }}
            >
              {/* Pure GPU-composited smooth caret bar (Monkeytype-grade glide) */}
              <div
                ref={caretRef}
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 top-0 rounded-[2px] kf-caret-bar ${!isStarted ? 'kf-caret-blink' : ''}`}
                style={{
                  backgroundColor:
                    settings.caretStyle === 'block'
                      ? 'color-mix(in srgb, var(--kf-caret) 36%, transparent)'
                      : 'var(--kf-caret)',
                  border:
                    settings.caretStyle === 'block' ? '1px solid var(--kf-caret)' : 'none',
                }}
              />
              {words.map((word, idx) => (
                <WordItem
                  key={`${runKey}-${idx}`}
                  word={word}
                  typed={idx === currentIdx ? currentInput : (typedWords[idx] ?? '')}
                  isCurrent={idx === currentIdx}
                  isPast={idx < currentIdx}
                  wordIndex={idx}
                  blindMode={settings.blindMode}
                  shake={shakeWordIdx === idx}
                />
              ))}
            </div>
          </div>
        )}

        {/* Focus Lost Resume Overlay */}
        {!isFocused && settings.mode !== 'zen' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
              style={{
                backgroundColor: 'var(--kf-surface-strong)',
                border: '1px solid var(--kf-border)',
                color: 'var(--kf-text)',
              }}
            >
              <MousePointerClick className="h-4 w-4" style={{ color: 'var(--kf-accent)' }} aria-hidden="true" />
              Click here or press any key to resume
            </div>
          </div>
        )}
      </div>

      {/* Bottom Restart Action + Quiet Keyboard Hint */}
      <div className="mt-7 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRestart();
          }}
          aria-label="Restart test"
          title="Restart test (Tab + Enter)"
          className="kf-focus inline-flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            color: tabArmed ? 'var(--kf-accent)' : 'var(--kf-muted)',
            backgroundColor: tabArmed ? 'var(--kf-surface)' : 'transparent',
            border: tabArmed ? '1px solid var(--kf-accent)' : '1px solid transparent',
          }}
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <div
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs transition-opacity duration-300"
          style={{
            color: 'var(--kf-muted)',
            opacity: isStarted ? 0.25 : 0.85,
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <kbd
              className="font-mono-kf rounded px-1.5 py-0.5 text-[11px]"
              style={{
                backgroundColor: 'var(--kf-surface)',
                border: '1px solid var(--kf-border)',
                color: 'var(--kf-text)',
              }}
            >
              tab
            </kbd>
            <span>+</span>
            <kbd
              className="font-mono-kf rounded px-1.5 py-0.5 text-[11px]"
              style={{
                backgroundColor: 'var(--kf-surface)',
                border: '1px solid var(--kf-border)',
                color: 'var(--kf-text)',
              }}
            >
              enter
            </kbd>
            <span className="ml-0.5">restart test</span>
          </span>

          <span aria-hidden="true">·</span>

          <span className="inline-flex items-center gap-1.5">
            <kbd
              className="font-mono-kf rounded px-1.5 py-0.5 text-[11px]"
              style={{
                backgroundColor: 'var(--kf-surface)',
                border: '1px solid var(--kf-border)',
                color: 'var(--kf-text)',
              }}
            >
              esc
            </kbd>
            <span>command line</span>
          </span>
        </div>
      </div>
    </div>
  );
};
