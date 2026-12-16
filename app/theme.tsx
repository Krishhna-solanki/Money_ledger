'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'system' | 'light' | 'dark';
const storageKey = 'khata-theme';
const mediaQuery = '(prefers-color-scheme: dark)';
const parseTheme = (value: string | null): Theme => value === 'light' || value === 'dark' ? value : 'system';
const ThemeContext = createContext<{ theme: Theme; dark: boolean; chooseTheme: (theme: Theme) => void }>({
  theme: 'system', dark: false, chooseTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('system');
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(mediaQuery);
    const apply = () => {
      let preference: Theme = 'system';
      try { preference = parseTheme(localStorage.getItem(storageKey)); } catch {}
      const activeDark = preference === 'dark' || (preference === 'system' && media.matches);
      document.documentElement.dataset.theme = activeDark ? 'dark' : 'light';
      setTheme(preference);
      setDark(activeDark);
    };
    apply();
    const sync = (event: StorageEvent) => { if (event.key === storageKey || event.key === null) apply(); };
    media.addEventListener('change', apply);
    window.addEventListener('storage', sync);
    return () => {
      media.removeEventListener('change', apply);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function chooseTheme(preference: Theme) {
    const activeDark = preference === 'dark' || (preference === 'system' && window.matchMedia(mediaQuery).matches);
    try { localStorage.setItem(storageKey, preference); } catch {}
    document.documentElement.dataset.theme = activeDark ? 'dark' : 'light';
    setTheme(preference);
    setDark(activeDark);
  }

  return <ThemeContext.Provider value={{ theme, dark, chooseTheme }}>{children}</ThemeContext.Provider>;
}

export function ThemeToggle() {
  const { dark, chooseTheme } = useContext(ThemeContext);
  const label = dark ? 'Use light mode' : 'Use dark mode';
  return <button type="button" className="icon-button" aria-label={label} title={label}
    onClick={() => chooseTheme(dark ? 'light' : 'dark')}>
    {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
  </button>;
}

export function ThemePreference() {
  const { theme, chooseTheme } = useContext(ThemeContext);
  return <label className="field"><span>Color theme</span>
    <select value={theme} onChange={event => chooseTheme(parseTheme(event.target.value))}>
      <option value="system">Follow device</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  </label>;
}
