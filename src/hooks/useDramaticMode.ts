import { useEffect, useState } from 'react';

const STORAGE_KEY = 'nome-games:dramatic-mode';

function readStored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function useDramaticMode(): { dramatic: boolean; toggle: () => void } {
  const [dramatic, setDramatic] = useState(readStored);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, dramatic ? 'on' : 'off');
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this session.
    }
  }, [dramatic]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setDramatic(event.newValue === 'on');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { dramatic, toggle: () => setDramatic((value) => !value) };
}
