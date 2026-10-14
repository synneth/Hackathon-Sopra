import { useEffect, useState } from 'react';

export type ColorScheme = 'dark' | 'light';

const STORAGE_KEY = 'nome-games:color-scheme';

function readStored(): ColorScheme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function useColorScheme(): { scheme: ColorScheme; toggle: () => void } {
  const [scheme, setScheme] = useState<ColorScheme>(readStored);

  useEffect(() => {
    document.documentElement.classList.toggle('light', scheme === 'light');
    try {
      localStorage.setItem(STORAGE_KEY, scheme);
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this session.
    }
  }, [scheme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setScheme(event.newValue === 'light' ? 'light' : 'dark');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { scheme, toggle: () => setScheme((value) => (value === 'light' ? 'dark' : 'light')) };
}
