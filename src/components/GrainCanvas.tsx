import React, { useMemo } from 'react';
import { GrainLevel, ThemeSpec } from '../types';

interface GrainCanvasProps {
  theme: ThemeSpec;
  grainLevel: GrainLevel;
  ambientMotion: boolean;
}

// Pre-bake a crisp monochrome PNG grain tile once per light/dark mode so the browser
// NEVER re-runs an expensive SVG feTurbulence filter on every animation frame.
const grainCache: { dark?: string; light?: string } = {};

function getGrainTile(isDark: boolean): string {
  const key = isDark ? 'dark' : 'light';
  if (grainCache[key]) return grainCache[key]!;
  if (typeof document === 'undefined') return '';

  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const data = img.data;
  // Crisp film grain specks matching dark/light palettes
  const val = isDark ? 255 : 22;
  for (let i = 0; i < data.length; i += 4) {
    const n = Math.random();
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = Math.round(n * n * 165);
  }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL('image/png');
  grainCache[key] = url;
  return url;
}

export const GrainCanvas: React.FC<GrainCanvasProps> = React.memo(
  ({ theme, grainLevel, ambientMotion }) => {
    const grainUrl = useMemo(() => getGrainTile(theme.isDark), [theme.isDark]);

    const grainOpacity =
      grainLevel === 'off'
        ? 0
        : grainLevel === 'subtle'
          ? theme.mesh.defaultGrain * 0.42
          : theme.mesh.defaultGrain * 0.72;

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          zIndex: 0,
          contain: 'strict',
          isolation: 'isolate',
          backgroundColor: theme.mesh.base,
          transition: 'background-color 360ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Primary luminous gradient field (pure GPU alpha layer, zero mix-blend stall) */}
        <div
          className={`absolute -inset-[10%] ${ambientMotion ? 'kf-mesh-a' : ''}`}
          style={{
            backgroundImage: theme.mesh.blobA,
            opacity: theme.isDark ? 0.78 : 0.92,
          }}
        />
        {/* Secondary atmospheric counter-glow */}
        <div
          className={`absolute -inset-[10%] ${ambientMotion ? 'kf-mesh-b' : ''}`}
          style={{
            backgroundImage: theme.mesh.blobB,
            opacity: theme.isDark ? 0.72 : 0.9,
          }}
        />
        {/* Tertiary depth wash */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: theme.mesh.blobC,
            opacity: theme.isDark ? 0.7 : 0.85,
          }}
        />
        {/* Static pre-baked PNG grain tile (zero per-frame CPU rasterization!) */}
        {grainOpacity > 0 && grainUrl && (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${grainUrl})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '160px 160px',
              opacity: grainOpacity,
            }}
          />
        )}
      </div>
    );
  },
);

GrainCanvas.displayName = 'GrainCanvas';
