import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Palette, Clock, Volume2, RotateCcw, BarChart3, Settings, Sliders } from 'lucide-react';
import { THEMES } from '../data/themes';
import { NavTab, SoundPack, TypingSettings } from '../types';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  settings: TypingSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<TypingSettings>) => void;
  onNavigate: (tab: NavTab) => void;
  onRestart: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  settings,
  onClose,
  onUpdate,
  onNavigate,
  onRestart,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      { id: 'act-restart', group: 'Actions', label: 'Restart typing test', icon: RotateCcw, action: () => { onNavigate('practice'); onRestart(); } },
      { id: 'nav-stats', group: 'Navigation', label: 'Open progress & history', icon: BarChart3, action: () => onNavigate('stats') },
      { id: 'nav-themes', group: 'Navigation', label: 'Browse theme gallery', icon: Palette, action: () => onNavigate('themes') },
      { id: 'nav-settings', group: 'Navigation', label: 'Open studio preferences', icon: Settings, action: () => onNavigate('settings') },
    ];

    THEMES.forEach((t) => {
      list.push({
        id: `theme-${t.id}`,
        group: 'Themes',
        label: `Theme: ${t.name}${settings.themeId === t.id ? ' (active)' : ''}`,
        icon: Palette,
        action: () => onUpdate({ themeId: t.id }),
      });
    });

    [15, 30, 60, 120].forEach((d) => {
      list.push({
        id: `time-${d}`,
        group: 'Modes',
        label: `Mode: time ${d}s`,
        icon: Clock,
        action: () => { onUpdate({ mode: 'time', duration: d }); onNavigate('practice'); },
      });
    });

    [10, 25, 50, 100].forEach((c) => {
      list.push({
        id: `words-${c}`,
        group: 'Modes',
        label: `Mode: words ${c}`,
        icon: Sliders,
        action: () => { onUpdate({ mode: 'words', wordCount: c }); onNavigate('practice'); },
      });
    });

    (['off', 'thock', 'creamy', 'typewriter', 'bubble'] as SoundPack[]).forEach((sp) => {
      list.push({
        id: `sound-${sp}`,
        group: 'Sound',
        label: `Sound: ${sp}`,
        icon: Volume2,
        action: () => onUpdate({ soundPack: sp }),
      });
    });

    return list;
  }, [onNavigate, onRestart, onUpdate, settings.themeId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].action();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      style={{ backgroundColor: 'rgba(0,0,0,0.52)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Command palette"
        className="kf-view-enter w-full max-w-lg overflow-hidden rounded-2xl"
        style={{
          backgroundColor: 'var(--kf-surface-strong)',
          border: '1px solid var(--kf-border)',
          color: 'var(--kf-text)',
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div
          className="flex items-center gap-3 px-4 py-3.5"
          style={{ borderBottom: '1px solid var(--kf-border)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--kf-muted)' }} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a theme, mode, sound, or action..."
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--kf-text)' }}
          />
          <kbd
            className="font-mono-kf rounded px-1.5 py-0.5 text-[10px]"
            style={{ backgroundColor: 'var(--kf-surface)', border: '1px solid var(--kf-border)', color: 'var(--kf-muted)' }}
          >
            esc
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto kf-scroll p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm" style={{ color: 'var(--kf-muted)' }}>
              No matching commands
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-75 cursor-pointer"
                  style={{
                    backgroundColor: active ? 'color-mix(in srgb, var(--kf-accent) 16%, transparent)' : 'transparent',
                    color: active ? 'var(--kf-text)' : 'var(--kf-muted)',
                  }}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="text-[11px] shrink-0" style={{ color: 'var(--kf-muted)' }}>
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
