import React from 'react';
import { Volume2 } from 'lucide-react';
import {
  CaretStyle,
  GrainLevel,
  SoundPack,
  TypingFontMode,
  TypingSettings,
} from '../types';
import { soundEngine } from '../utils/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: TypingSettings;
  onUpdate: (patch: Partial<TypingSettings>) => void;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-1 rounded-lg p-1"
      style={{
        backgroundColor: 'var(--kf-surface)',
        border: '1px solid var(--kf-border)',
      }}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className="kf-focus rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer"
            style={{
              backgroundColor: active ? 'var(--kf-accent)' : 'transparent',
              color: active ? 'var(--kf-accent-ink)' : 'var(--kf-muted)',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4" style={{ borderBottom: '1px solid var(--kf-border)' }}>
      <div>
        <div className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>{label}</div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--kf-muted)' }}>{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className="kf-focus relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 cursor-pointer"
        style={{
          backgroundColor: checked ? 'var(--kf-accent)' : 'rgba(128,128,128,0.28)',
        }}
      >
        <span
          aria-hidden="true"
          className="block h-4 w-4 rounded-full transition-transform duration-150"
          style={{
            backgroundColor: checked ? 'var(--kf-accent-ink)' : '#fff',
            transform: checked ? 'translate3d(24px, 0, 0)' : 'translate3d(4px, 0, 0)',
          }}
        />
      </button>
    </div>
  );
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdate }) => {
  const shortcuts = [
    { keys: 'Tab → Enter', action: 'Restart current typing test immediately' },
    { keys: 'Esc', action: 'Open or close command palette' },
    { keys: 'Ctrl / Cmd + Shift + P', action: 'Open command palette anytime' },
    { keys: 'Ctrl / Cmd + Backspace', action: 'Delete current word or jump back to mistake' },
    { keys: 'Shift + Enter', action: 'Finish a zen mode session' },
  ];

  return (
    <div className="kf-view-enter mx-auto flex w-full max-w-[920px] flex-col gap-10 px-5 py-6 sm:px-8">
      <div>
        <h1
          className="font-display-kf text-3xl sm:text-4xl font-semibold tracking-tight"
          style={{ color: 'var(--kf-text)' }}
        >
          Studio preferences
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--kf-muted)' }}>
          Fine-tune typing feel, tactile acoustics, caret motion, and offline installation.
        </p>
      </div>

      {/* Sound */}
      <section>
        <h2 className="mb-3 text-xs font-semibold" style={{ color: 'var(--kf-muted)' }}>
          Acoustics
        </h2>
        <div className="flex flex-col gap-4 py-4" style={{ borderTop: '1px solid var(--kf-border)', borderBottom: '1px solid var(--kf-border)' }}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>Keystroke sound</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--kf-muted)' }}>Zero-latency Web Audio mechanical synthesis</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented<SoundPack>
                value={settings.soundPack}
                options={[
                  { id: 'off', label: 'Off' },
                  { id: 'thock', label: 'Thock' },
                  { id: 'creamy', label: 'Creamy' },
                  { id: 'typewriter', label: 'Typewriter' },
                  { id: 'bubble', label: 'Bubble' },
                ]}
                onChange={(soundPack) => {
                  onUpdate({ soundPack });
                  soundEngine.playKey(soundPack, settings.soundVolume);
                }}
              />
              {settings.soundPack !== 'off' && (
                <button
                  type="button"
                  onClick={() => soundEngine.playKey(settings.soundPack, settings.soundVolume)}
                  aria-label="Preview key sound"
                  className="kf-focus inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
                  style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)', color: 'var(--kf-text)' }}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {settings.soundPack !== 'off' && (
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs" style={{ color: 'var(--kf-muted)' }}>Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.soundVolume}
                onChange={(e) => onUpdate({ soundVolume: Number(e.target.value) })}
                aria-label="Keystroke volume"
                className="w-48 cursor-pointer accent-current"
                style={{ color: 'var(--kf-accent)' }}
              />
            </div>
          )}
        </div>
      </section>

      {/* Typography & Atmosphere */}
      <section>
        <h2 className="mb-3 text-xs font-semibold" style={{ color: 'var(--kf-muted)' }}>
          Typography &amp; atmosphere
        </h2>
        <div style={{ borderTop: '1px solid var(--kf-border)' }}>
          <div className="flex flex-wrap items-center justify-between gap-4 py-4" style={{ borderBottom: '1px solid var(--kf-border)' }}>
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>Typing font</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--kf-muted)' }}>Use monospace precision or your active theme display face</div>
            </div>
            <Segmented<TypingFontMode>
              value={settings.typingFont}
              options={[
                { id: 'mono', label: 'Mono' },
                { id: 'sans', label: 'Geometric' },
                { id: 'display', label: 'Theme Display' },
              ]}
              onChange={(typingFont) => onUpdate({ typingFont })}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-4" style={{ borderBottom: '1px solid var(--kf-border)' }}>
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>Text size</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--kf-muted)' }}>Scale word canvas comfort for desktop or mobile</div>
            </div>
            <Segmented<'sm' | 'md' | 'lg'>
              value={settings.fontSize}
              options={[
                { id: 'sm', label: 'Small' },
                { id: 'md', label: 'Medium' },
                { id: 'lg', label: 'Large' },
              ]}
              onChange={(fontSize) => onUpdate({ fontSize })}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-4" style={{ borderBottom: '1px solid var(--kf-border)' }}>
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>Caret style</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--kf-muted)' }}>Choose how your active character cursor renders</div>
            </div>
            <Segmented<CaretStyle>
              value={settings.caretStyle}
              options={[
                { id: 'line', label: 'Line' },
                { id: 'block', label: 'Block' },
                { id: 'underline', label: 'Underline' },
              ]}
              onChange={(caretStyle) => onUpdate({ caretStyle })}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-4" style={{ borderBottom: '1px solid var(--kf-border)' }}>
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>Film grain</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--kf-muted)' }}>Tactile analog grain layered across your mesh backdrop</div>
            </div>
            <Segmented<GrainLevel>
              value={settings.grainLevel}
              options={[
                { id: 'off', label: 'Off' },
                { id: 'subtle', label: 'Subtle' },
                { id: 'editorial', label: 'Editorial' },
              ]}
              onChange={(grainLevel) => onUpdate({ grainLevel })}
            />
          </div>

          <ToggleRow
            label="Smooth caret glide"
            description="Hardware-accelerated spring interpolation between every keystroke"
            checked={settings.smoothCaret}
            onToggle={() => onUpdate({ smoothCaret: !settings.smoothCaret })}
          />
          <ToggleRow
            label="Ambient mesh motion"
            description="Gentle GPU drift across the grainy gradient lighting"
            checked={settings.ambientMotion}
            onToggle={() => onUpdate({ ambientMotion: !settings.ambientMotion })}
          />
          <ToggleRow
            label="Live WPM readout"
            description="Display your real-time speed counter beside the timer while typing"
            checked={settings.showLiveWpm}
            onToggle={() => onUpdate({ showLiveWpm: !settings.showLiveWpm })}
          />
          <ToggleRow
            label="Blind mode"
            description="Hide error colors while typing to build uninterrupted rhythm"
            checked={settings.blindMode}
            onToggle={() => onUpdate({ blindMode: !settings.blindMode })}
          />
          <ToggleRow
            label="Stop on error"
            description="Block progression until each character matches exactly"
            checked={settings.stopOnError}
            onToggle={() => onUpdate({ stopOnError: !settings.stopOnError })}
          />
          <ToggleRow
            label="Confidence mode"
            description="Disable backspace so every keystroke commits forward"
            checked={settings.confidenceMode}
            onToggle={() => onUpdate({ confidenceMode: !settings.confidenceMode })}
          />
        </div>
      </section>

      {/* PWA Installation */}
      <section>
        <h2 className="mb-3 text-xs font-semibold" style={{ color: 'var(--kf-muted)' }}>
          Offline web app
        </h2>
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl p-5"
          style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)' }}
        >
          <div>
            <div className="text-sm font-medium" style={{ color: 'var(--kf-text)' }}>
              Install Keyflow on this device
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--kf-muted)' }}>
              Runs standalone at full frame rate with cached fonts, word packs, and local session history.
            </div>
          </div>
          <PWAInstallButton variant="card" />
        </div>
      </section>

      {/* Keyboard Shortcuts */}
      <section>
        <h2 className="mb-3 text-xs font-semibold" style={{ color: 'var(--kf-muted)' }}>
          Keyboard shortcuts
        </h2>
        <div style={{ borderTop: '1px solid var(--kf-border)' }}>
          {shortcuts.map((s) => (
            <div
              key={s.keys}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              style={{ borderBottom: '1px solid var(--kf-border)' }}
            >
              <span style={{ color: 'var(--kf-muted)' }}>{s.action}</span>
              <kbd
                className="font-mono-kf rounded-md px-2.5 py-1 text-xs"
                style={{
                  backgroundColor: 'var(--kf-surface)',
                  border: '1px solid var(--kf-border)',
                  color: 'var(--kf-text)',
                }}
              >
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
