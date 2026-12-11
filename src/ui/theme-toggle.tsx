import { useEffect, useState, useSyncExternalStore } from 'react';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeToSystemTheme(onChange: () => void): () => void {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function ThemeToggle() {
  const systemDark = useSyncExternalStore(
    subscribeToSystemTheme,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  );
  const [override, setOverride] = useState<'light' | 'dark' | undefined>(
    undefined,
  );
  const dark = override === undefined ? systemDark : override === 'dark';

  useEffect(() => {
    if (override === undefined) {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = override;
    }
  }, [override]);

  return (
    <button
      type="button"
      aria-pressed={dark}
      onClick={() => setOverride(dark ? 'light' : 'dark')}
    >
      Dark theme
    </button>
  );
}
