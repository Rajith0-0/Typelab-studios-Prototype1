import React from 'react';
import { Check } from 'lucide-react';
import { THEMES } from '../data/themes';
import { ThemeId } from '../types';

interface ThemesViewProps {
  activeThemeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
}

export const ThemesView: React.FC<ThemesViewProps> = ({
  activeThemeId,
  onSelectTheme,
}) => {
  return (
    <div className="kf-view-enter mx-auto w-full max-w-[1120px] px-5 py-6 sm:px-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="font-display-kf text-3xl sm:text-4xl font-semibold tracking-tight"
            style={{ color: 'var(--kf-text)', textWrap: 'balance' }}
          >
            Typography &amp; color palettes
          </h1>
          <p className="mt-2 text-sm max-w-[56ch]" style={{ color: 'var(--kf-muted)' }}>
            Select any grainy gradient theme to switch the canvas, font pairing, caret, and telemetry chart instantly.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {THEMES.map((t) => {
          const isActive = t.id === activeThemeId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTheme(t.id)}
              className="kf-focus group relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-2xl p-6 text-left transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
              style={{
                backgroundColor: t.mesh.base,
                border: isActive
                  ? `2px solid ${t.vars.accent}`
                  : `1px solid ${t.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,20,18,0.14)'}`,
              }}
            >
              {/* Authentic live grainy gradient layers */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[10%]"
                style={{
                  backgroundImage: t.mesh.blobA,
                  mixBlendMode: t.mesh.blendA as React.CSSProperties['mixBlendMode'],
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[10%]"
                style={{
                  backgroundImage: t.mesh.blobB,
                  mixBlendMode: t.mesh.blendB as React.CSSProperties['mixBlendMode'],
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ backgroundImage: t.mesh.blobC }}
              />
              <div
                aria-hidden="true"
                className="kf-grain pointer-events-none absolute inset-0"
                style={{
                  opacity: t.mesh.defaultGrain,
                  mixBlendMode: t.mesh.grainBlend,
                }}
              />

              {/* Top row: swatches + active check */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {t.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="inline-block h-3.5 w-3.5 rounded-full"
                      style={{
                        backgroundColor: hex,
                        border: t.isDark ? '1px solid rgba(255,255,255,0.28)' : '1px solid rgba(0,0,0,0.2)',
                      }}
                    />
                  ))}
                </div>
                {isActive && (
                  <span
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: t.vars.accent,
                      color: t.vars.accentInk,
                    }}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>

              {/* Center specimen echoing user's uploaded cards */}
              <div className="relative z-10 my-auto py-4 text-center">
                <div
                  className={
                    t.id === 'instrument-serif'
                      ? 'text-4xl sm:text-[2.75rem] leading-none tracking-tight'
                      : 'text-3xl sm:text-[2.15rem] font-semibold leading-tight tracking-tight'
                  }
                  style={{
                    fontFamily: t.displayFont,
                    color: t.vars.text,
                  }}
                >
                  {t.name}
                </div>
              </div>

              {/* Bottom caption echoing uploaded design cards */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="text-xs font-medium truncate" style={{ color: t.vars.text, opacity: 0.82 }}>
                  {t.tagline}
                </span>
                <span className="text-[11px] whitespace-nowrap shrink-0" style={{ color: t.vars.muted }}>
                  {isActive ? 'Active' : t.isDark ? 'Dark' : 'Light'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
