import React from 'react';
import { AtSign, Hash, BookOpen, Clock, AlignLeft, Infinity as InfinityIcon } from 'lucide-react';
import { TestMode, TypingSettings, WordBankId } from '../types';

interface ModeToolbarProps {
  settings: TypingSettings;
  onUpdate: (patch: Partial<TypingSettings>) => void;
  isFocusActive: boolean;
}

const DURATIONS = [15, 30, 60, 120];
const WORD_COUNTS = [10, 25, 50, 100];
const BANKS: Array<{ id: WordBankId; label: string }> = [
  { id: 'english', label: 'english' },
  { id: 'english1k', label: 'english 1k' },
  { id: 'code', label: 'code' },
  { id: 'literature', label: 'literature' },
];

export const ModeToolbar: React.FC<ModeToolbarProps> = ({
  settings,
  onUpdate,
  isFocusActive,
}) => {
  const modeButton = (mode: TestMode, label: string, Icon: React.FC<{ className?: string }>) => {
    const active = settings.mode === mode;
    return (
      <button
        key={mode}
        type="button"
        onClick={() => onUpdate({ mode })}
        className="kf-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
        style={{
          color: active ? 'var(--kf-accent)' : 'var(--kf-muted)',
        }}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div
      className="mx-auto flex w-full max-w-fit flex-wrap items-center justify-center gap-x-1 gap-y-1.5 rounded-xl px-3 py-1.5 transition-opacity duration-300"
      style={{
        backgroundColor: 'var(--kf-surface)',
        border: '1px solid var(--kf-border)',
        backdropFilter: 'blur(12px)',
        opacity: isFocusActive ? 0 : 1,
        pointerEvents: isFocusActive ? 'none' : 'auto',
      }}
    >
      {/* Modifiers */}
      <button
        type="button"
        onClick={() => onUpdate({ punctuation: !settings.punctuation })}
        disabled={settings.mode === 'quote' || settings.mode === 'zen' || settings.wordBank === 'code'}
        className="kf-focus inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-35 cursor-pointer"
        style={{
          color: settings.punctuation && settings.mode !== 'quote' ? 'var(--kf-accent)' : 'var(--kf-muted)',
        }}
        title="Toggle punctuation"
      >
        <AtSign className="h-3 w-3" aria-hidden="true" />
        punctuation
      </button>
      <button
        type="button"
        onClick={() => onUpdate({ numbers: !settings.numbers })}
        disabled={settings.mode === 'quote' || settings.mode === 'zen' || settings.wordBank === 'code'}
        className="kf-focus inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-35 cursor-pointer"
        style={{
          color: settings.numbers && settings.mode !== 'quote' ? 'var(--kf-accent)' : 'var(--kf-muted)',
        }}
        title="Toggle numbers"
      >
        <Hash className="h-3 w-3" aria-hidden="true" />
        numbers
      </button>

      <span
        aria-hidden="true"
        className="mx-1.5 hidden h-4 w-px sm:inline-block"
        style={{ backgroundColor: 'var(--kf-border)' }}
      />

      {/* Mode Selection */}
      {modeButton('time', 'time', Clock)}
      {modeButton('words', 'words', AlignLeft)}
      {modeButton('quote', 'quote', BookOpen)}
      {modeButton('zen', 'zen', InfinityIcon)}

      {/* Duration / Count Sub-options */}
      {(settings.mode === 'time' || settings.mode === 'words') && (
        <>
          <span
            aria-hidden="true"
            className="mx-1.5 hidden h-4 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--kf-border)' }}
          />
          {settings.mode === 'time'
            ? DURATIONS.map((d) => {
                const active = settings.duration === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdate({ duration: d })}
                    className="kf-focus font-mono-kf rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                    style={{
                      color: active ? 'var(--kf-accent)' : 'var(--kf-muted)',
                    }}
                  >
                    {d}
                  </button>
                );
              })
            : WORD_COUNTS.map((c) => {
                const active = settings.wordCount === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onUpdate({ wordCount: c })}
                    className="kf-focus font-mono-kf rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                    style={{
                      color: active ? 'var(--kf-accent)' : 'var(--kf-muted)',
                    }}
                  >
                    {c}
                  </button>
                );
              })}
        </>
      )}

      {/* Word Bank */}
      {settings.mode !== 'quote' && settings.mode !== 'zen' && (
        <>
          <span
            aria-hidden="true"
            className="mx-1.5 hidden h-4 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--kf-border)' }}
          />
          <select
            aria-label="Word pack"
            value={settings.wordBank}
            onChange={(e) => onUpdate({ wordBank: e.target.value as WordBankId })}
            className="kf-focus rounded-md bg-transparent px-2 py-1 text-xs font-medium cursor-pointer outline-none"
            style={{ color: 'var(--kf-muted)' }}
          >
            {BANKS.map((b) => (
              <option key={b.id} value={b.id} style={{ backgroundColor: '#111418', color: '#f3f6f7' }}>
                {b.label}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  );
};
