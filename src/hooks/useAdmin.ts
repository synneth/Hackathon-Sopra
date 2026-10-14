import { useState } from 'react';

const STORAGE_KEY = 'nome-games:admin';

// Demo-only lock: the PIN lives in the frontend, so this is not real security.
const ADMIN_PIN = 'admin';

function readStored(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function writeStored(value: boolean): void {
  try {
    if (value) {
      sessionStorage.setItem(STORAGE_KEY, 'on');
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode); the login still works until the page reloads.
  }
}

export function useAdmin(): { isAdmin: boolean; login: (pin: string) => boolean; logout: () => void } {
  const [isAdmin, setIsAdmin] = useState(readStored);

  function login(pin: string): boolean {
    const ok = pin === ADMIN_PIN;
    if (ok) {
      writeStored(true);
      setIsAdmin(true);
    }
    return ok;
  }

  function logout(): void {
    writeStored(false);
    setIsAdmin(false);
  }

  return { isAdmin, login, logout };
}
