import React from 'react';
import { Keyboard, BarChart3, Palette, Settings } from 'lucide-react';
import { NavTab } from '../types';

interface MobileNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isFocusActive: boolean;
}

const ITEMS: Array<{ id: NavTab; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'practice', label: 'Practice', Icon: Keyboard },
  { id: 'stats', label: 'Stats', Icon: BarChart3 },
  { id: 'themes', label: 'Themes', Icon: Palette },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  onSelectTab,
  isFocusActive,
}) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 items-center px-2 pt-1.5 pb-safe md:hidden transition-opacity duration-300"
      style={{
        backgroundColor: 'var(--kf-surface-strong)',
        borderTop: '1px solid var(--kf-border)',
        backdropFilter: 'blur(14px)',
        opacity: isFocusActive ? 0.12 : 1,
      }}
    >
      {ITEMS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className="kf-focus flex min-h-[44px] flex-col items-center justify-center gap-0.5 cursor-pointer"
            style={{ color: active ? 'var(--kf-accent)' : 'var(--kf-muted)' }}
          >
            <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        );
      })}
    </nav>
  );
};
