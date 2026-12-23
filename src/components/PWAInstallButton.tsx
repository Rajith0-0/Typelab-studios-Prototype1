import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
  fallbackAction?: React.ReactNode;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  fallbackAction = null,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <span className="text-sm" style={{ color: 'var(--kf-muted)' }}>
          Installed as standalone app
        </span>
      );
    }
    return <>{fallbackAction}</>;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="kf-focus inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-[0.97] cursor-pointer"
        style={{
          backgroundColor: 'var(--kf-accent)',
          color: 'var(--kf-accent-ink)',
        }}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="kf-focus inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--kf-accent)',
            color: 'var(--kf-accent-ink)',
          }}
        >
          <Share className="h-3.5 w-3.5" aria-hidden="true" />
          Install App
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.58)', backdropFilter: 'blur(6px)' }}
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="kf-view-enter w-full max-w-sm rounded-2xl p-6"
              style={{
                backgroundColor: 'var(--kf-surface-strong)',
                border: '1px solid var(--kf-border)',
                color: 'var(--kf-text)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display-kf text-lg font-semibold">
                  Install on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="kf-focus rounded-lg p-1.5 cursor-pointer"
                  style={{ color: 'var(--kf-muted)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--kf-muted)' }}>
                <li>1. Tap the Share button in Safari toolbar.</li>
                <li>2. Scroll down and select Add to Home Screen.</li>
                <li>3. Launch Keyflow anytime offline from your home screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="kf-focus mt-6 w-full rounded-lg py-2.5 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--kf-accent)',
                  color: 'var(--kf-accent-ink)',
                }}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'card') {
    return (
      <span className="text-sm" style={{ color: 'var(--kf-muted)' }}>
        Use your browser menu and select Install App to launch Keyflow offline.
      </span>
    );
  }

  return <>{fallbackAction}</>;
};
