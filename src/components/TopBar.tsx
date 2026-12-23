import React from 'react';
import { NavTab } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenCommand: () => void;
  isFocusActive: boolean;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'practice', label: 'Practice' },
  { id: 'stats', label: 'Stats' },
  { id: 'themes', label: 'Themes' },
  { id: 'settings', label: 'Settings' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenCommand,
  isFocusActive,
}) => {
  return (
    <header
      className="relative z-20 mx-auto flex w-full max-w-[1200px] items-center justify-between gap-8 px-5 py-5 sm:px-8 transition-opacity duration-300"
      style={{ opacity: isFocusActive ? 0.14 : 1 }}
    >
      {/* Zone 1: Single-line Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectTab('practice')}
        className="kf-focus font-display-kf text-xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
        style={{ color: 'var(--kf-text)' }}
      >
        Keyflow
      </button>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="kf-focus relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
              style={{
                color: active ? 'var(--kf-text)' : 'var(--kf-muted)',
              }}
            >
              {item.label}
              <span
                aria-hidden="true"
                className="block h-[1.5px] w-full origin-left transition-transform duration-200"
                style={{
                  backgroundColor: 'var(--kf-accent)',
                  transform: active ? 'scaleX(1)' : 'scaleX(0)',
                }}
              />
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <PWAInstallButton
          fallbackAction={
            <button
              type="button"
              onClick={onOpenCommand}
              className="kf-focus rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-85 cursor-pointer"
              style={{
                backgroundColor: 'var(--kf-accent)',
                color: 'var(--kf-accent-ink)',
              }}
            >
              Command
            </button>
          }
        />
      </div>
    </header>
  );
};
