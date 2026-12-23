import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium"
      style={{
        backgroundColor: 'var(--kf-surface-strong)',
        border: '1px solid var(--kf-border)',
        color: 'var(--kf-text)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <WifiOff className="h-3.5 w-3.5" style={{ color: 'var(--kf-accent-secondary)' }} aria-hidden="true" />
      <span>Offline mode — local history active</span>
    </div>
  );
};
