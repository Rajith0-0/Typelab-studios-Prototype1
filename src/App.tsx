import { useCallback, useEffect, useMemo, useState } from 'react';
import { THEME_MAP } from './data/themes';
import {
  DEFAULT_SETTINGS,
  NavTab,
  TestResult,
  TypingSettings,
} from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { getPersonalBestKey } from './utils/stats';
import { GrainCanvas } from './components/GrainCanvas';
import { TopBar } from './components/TopBar';
import { MobileNav } from './components/MobileNav';
import { ModeToolbar } from './components/ModeToolbar';
import { TypingArea } from './components/TypingArea';
import { ResultsView } from './components/ResultsView';
import { ThemesView } from './components/ThemesView';
import { StatsView } from './components/StatsView';
import { SettingsView } from './components/SettingsView';
import { CommandPalette } from './components/CommandPalette';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const [settings, setSettings] = useLocalStorage<TypingSettings>('keyflow:settings:v1', DEFAULT_SETTINGS);
  const [history, setHistory] = useLocalStorage<TestResult[]>('keyflow:history:v1', []);

  const [activeTab, setActiveTab] = useState<NavTab>('practice');
  const [runKey, setRunKey] = useState(0);
  const [currentResult, setCurrentResult] = useState<TestResult | null>(null);
  const [inspectedResult, setInspectedResult] = useState<TestResult | null>(null);
  const [customWords, setCustomWords] = useState<string[] | null>(null);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isFocusActive, setIsFocusActive] = useState(false);

  const activeTheme = useMemo(
    () => THEME_MAP[settings.themeId] ?? THEME_MAP['neue-machina'],
    [settings.themeId],
  );

  // Sync theme CSS custom properties onto documentElement with zero React re-renders of static layers
  useEffect(() => {
    const root = document.documentElement;
    const v = activeTheme.vars;
    root.style.setProperty('--kf-bg', v.bg);
    root.style.setProperty('--kf-surface', v.surface);
    root.style.setProperty('--kf-surface-strong', v.surfaceStrong);
    root.style.setProperty('--kf-border', v.border);
    root.style.setProperty('--kf-text', v.text);
    root.style.setProperty('--kf-text-typed', v.textTyped);
    root.style.setProperty('--kf-text-untyped', v.textUntyped);
    root.style.setProperty('--kf-muted', v.muted);
    root.style.setProperty('--kf-accent', v.accent);
    root.style.setProperty('--kf-accent-secondary', v.accentSecondary);
    root.style.setProperty('--kf-accent-ink', v.accentInk);
    root.style.setProperty('--kf-error', v.error);
    root.style.setProperty('--kf-error-extra', v.errorExtra);
    root.style.setProperty('--kf-chart-wpm', v.chartWpm);
    root.style.setProperty('--kf-chart-raw', v.chartRaw);
    root.style.setProperty('--kf-caret', v.caret);
    root.style.setProperty('--kf-font-display', activeTheme.displayFont);
    root.style.setProperty('--kf-font-ui', activeTheme.uiFont);
    root.classList.toggle('dark', activeTheme.isDark);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', activeTheme.metaThemeColor);
  }, [activeTheme]);

  // Global keyboard shortcuts (Command Palette + unfreeze focus mode on mouse move)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsCommandOpen((open) => !open);
      } else if (
        (e.key.toLowerCase() === 'p' && (e.ctrlKey || e.metaKey) && e.shiftKey) ||
        (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))
      ) {
        e.preventDefault();
        setIsCommandOpen((open) => !open);
      }
    };
    const onMouseMove = () => {
      setIsFocusActive(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<TypingSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      if (
        patch.mode !== undefined ||
        patch.duration !== undefined ||
        patch.wordCount !== undefined ||
        patch.wordBank !== undefined ||
        patch.punctuation !== undefined ||
        patch.numbers !== undefined
      ) {
        setCustomWords(null);
        setCurrentResult(null);
        setRunKey((k) => k + 1);
      }
    },
    [setSettings],
  );

  const handleComplete = useCallback(
    (result: TestResult) => {
      const pbKey = getPersonalBestKey(result);
      const prevBest = history
        .filter((r) => getPersonalBestKey(r) === pbKey)
        .reduce((max, r) => Math.max(max, r.wpm), 0);
      const enriched: TestResult = {
        ...result,
        isPersonalBest: result.wpm > prevBest && result.wpm > 0,
      };
      setCurrentResult(enriched);
      setIsFocusActive(false);
      setHistory((prev) => [enriched, ...prev].slice(0, 200));
    },
    [history, setHistory],
  );

  const handleRestart = useCallback(() => {
    setCurrentResult(null);
    setRunKey((k) => k + 1);
    setIsFocusActive(false);
  }, []);

  const handleNextTest = useCallback(() => {
    setCustomWords(null);
    setCurrentResult(null);
    setRunKey((k) => k + 1);
  }, []);

  const handleRepeatTest = useCallback(() => {
    const source = inspectedResult ?? currentResult;
    if (source && source.words.length > 0) {
      setCustomWords(source.words.map((w) => w.target));
    }
    setInspectedResult(null);
    setCurrentResult(null);
    setActiveTab('practice');
    setRunKey((k) => k + 1);
  }, [currentResult, inspectedResult]);

  const handlePracticeMissed = useCallback((missedWords: string[]) => {
    const expanded: string[] = [];
    while (expanded.length < Math.max(15, missedWords.length * 2)) {
      expanded.push(...missedWords);
    }
    setCustomWords(expanded.slice(0, 30));
    setInspectedResult(null);
    setCurrentResult(null);
    setActiveTab('practice');
    setRunKey((k) => k + 1);
  }, []);

  const handleSelectTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    setInspectedResult(null);
    setIsFocusActive(false);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col">
      <GrainCanvas
        theme={activeTheme}
        grainLevel={settings.grainLevel}
        ambientMotion={settings.ambientMotion}
      />

      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenCommand={() => setIsCommandOpen(true)}
        isFocusActive={isFocusActive && activeTab === 'practice' && !currentResult}
      />

      <main className="relative z-10 flex flex-1 flex-col justify-center pb-20 md:pb-8">
        {activeTab === 'practice' && !currentResult && (
          <div className="kf-view-enter flex flex-1 flex-col items-center justify-center gap-12 py-4">
            <ModeToolbar
              settings={settings}
              onUpdate={updateSettings}
              isFocusActive={isFocusActive}
            />
            <TypingArea
              settings={settings}
              runKey={runKey}
              customWords={customWords}
              onComplete={handleComplete}
              onRestart={handleRestart}
              onActiveChange={setIsFocusActive}
            />
          </div>
        )}

        {activeTab === 'practice' && currentResult && (
          <ResultsView
            result={currentResult}
            theme={activeTheme}
            onNextTest={handleNextTest}
            onRepeatTest={handleRepeatTest}
            onPracticeMissed={handlePracticeMissed}
          />
        )}

        {activeTab === 'stats' && !inspectedResult && (
          <StatsView
            history={history}
            onInspectResult={setInspectedResult}
            onClearHistory={() => setHistory([])}
            onStartTyping={() => handleSelectTab('practice')}
          />
        )}

        {activeTab === 'stats' && inspectedResult && (
          <ResultsView
            result={inspectedResult}
            theme={activeTheme}
            onNextTest={() => {
              setInspectedResult(null);
              handleNextTest();
              setActiveTab('practice');
            }}
            onRepeatTest={handleRepeatTest}
            onPracticeMissed={handlePracticeMissed}
            onCloseHistoryView={() => setInspectedResult(null)}
          />
        )}

        {activeTab === 'themes' && (
          <ThemesView
            activeThemeId={settings.themeId}
            onSelectTheme={(themeId) => updateSettings({ themeId })}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView settings={settings} onUpdate={updateSettings} />
        )}
      </main>

      {/* Quiet minimal footer matching theme */}
      <footer
        className="relative z-10 mx-auto hidden w-full max-w-[1200px] items-center justify-between px-8 py-4 text-xs md:flex transition-opacity duration-300"
        style={{
          color: 'var(--kf-muted)',
          opacity: isFocusActive && activeTab === 'practice' && !currentResult ? 0.14 : 0.78,
        }}
      >
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => handleSelectTab('themes')}
            className="kf-focus hover:opacity-100 cursor-pointer"
          >
            {activeTheme.name.toLowerCase()}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="kf-focus hover:opacity-100 cursor-pointer"
          >
            command palette
          </button>
        </div>
        <span>offline ready</span>
      </footer>

      <MobileNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isFocusActive={isFocusActive && activeTab === 'practice' && !currentResult}
      />

      <CommandPalette
        open={isCommandOpen}
        settings={settings}
        onClose={() => setIsCommandOpen(false)}
        onUpdate={updateSettings}
        onNavigate={handleSelectTab}
        onRestart={handleRestart}
      />

      <OfflineIndicator />
    </div>
  );
}
