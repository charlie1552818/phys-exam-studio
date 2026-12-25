import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CloudMoon,
  LayoutGrid,
  Minimize2,
  Moon,
  RotateCcw,
  Sun,
  Waves,
} from 'lucide-react';
import {
  CLASSIC_THEMES,
  MINIMAL_THEMES,
  THEME_META,
  type EffectiveThemeResult,
  type ThemeMode,
} from '../utils/themeSchedule';

export function AppearanceMenu({
  themeState,
  onSelectTheme,
  onResetAuto,
  compact = false,
}: {
  themeState: EffectiveThemeResult;
  onSelectTheme: (theme: ThemeMode) => void;
  onResetAuto: () => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const current = themeState.theme;
  const meta = THEME_META[current];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const iconOf = (t: ThemeMode) => {
    if (t === 'minimal') return <Minimize2 size={15} aria-hidden="true" />;
    if (t === 'minimal-dark') return <Moon size={15} aria-hidden="true" />;
    if (t === 'suncoast') return <Waves size={15} aria-hidden="true" />;
    if (t === 'suncoast-dark') return <CloudMoon size={15} aria-hidden="true" />;
    if (t === 'light') return <Sun size={15} aria-hidden="true" />;
    return <Moon size={15} aria-hidden="true" />;
  };

  return (
    <div className="appearance-menu" ref={wrapRef}>
      <button
        type="button"
        className={compact ? 'min-appearance-btn' : 'theme-cycle-btn'}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`切换界面外观，当前为${meta.label}`}
        onClick={() => setOpen((v) => !v)}
      >
        {iconOf(current)}
        <span className={compact ? 'min-appearance-btn__label' : 'theme-cycle-btn__label'}>
          {meta.short}
        </span>
      </button>

      {open && (
        <div className="appearance-popover" role="menu" aria-label="界面外观选择">
          <div className="appearance-popover__group">
            <div className="appearance-popover__heading">
              <Minimize2 size={13} aria-hidden="true" />
              <span>极简双段外观（默认）</span>
            </div>
            {MINIMAL_THEMES.map((t) => {
              const m = THEME_META[t];
              const active = current === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={active ? 'appearance-opt appearance-opt--active' : 'appearance-opt'}
                  onClick={() => {
                    onSelectTheme(t);
                    setOpen(false);
                  }}
                >
                  <span className="appearance-opt__swatch" data-swatch={t} aria-hidden="true" />
                  <span className="appearance-opt__copy">
                    <span className="appearance-opt__name">{m.short}</span>
                    <span className="appearance-opt__desc">{m.desc}</span>
                  </span>
                  {active && <Check size={14} className="appearance-opt__check" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <div className="appearance-popover__divider" />

          <div className="appearance-popover__group">
            <div className="appearance-popover__heading">
              <LayoutGrid size={13} aria-hidden="true" />
              <span>完整工作台外观</span>
            </div>
            {CLASSIC_THEMES.map((t) => {
              const m = THEME_META[t];
              const active = current === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={active ? 'appearance-opt appearance-opt--active' : 'appearance-opt'}
                  onClick={() => {
                    onSelectTheme(t);
                    setOpen(false);
                  }}
                >
                  <span className="appearance-opt__swatch" data-swatch={t} aria-hidden="true" />
                  <span className="appearance-opt__copy">
                    <span className="appearance-opt__name">{m.short}</span>
                    <span className="appearance-opt__desc">{m.desc}</span>
                  </span>
                  {active && <Check size={14} className="appearance-opt__check" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {themeState.isManual && (
            <>
              <div className="appearance-popover__divider" />
              <button
                type="button"
                className="appearance-reset-btn"
                onClick={() => {
                  onResetAuto();
                  setOpen(false);
                }}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>恢复按北京时间自动切换</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
