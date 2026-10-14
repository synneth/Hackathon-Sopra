// Eies av rolle A. Se AGENTS.md.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAdmin } from '../hooks/useAdmin';
import { useColorScheme } from '../hooks/useColorScheme';
import { useLanguage, useStrings } from '../hooks/useLanguage';
import type { Translations } from '../lib/i18n';

const strings: Translations<{
  heading: string;
  password: string;
  submit: string;
  wrong: string;
  switchLanguage: string;
}> = {
  no: {
    heading: 'Logg inn som admin',
    password: 'Passord',
    submit: 'Logg inn',
    wrong: 'Feil passord.',
    switchLanguage: '🇬🇧 English',
  },
  en: {
    heading: 'Log in as admin',
    password: 'Password',
    submit: 'Log in',
    wrong: 'Wrong password.',
    switchLanguage: '🇳🇴 Norsk',
  },
};

function redirectTarget(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state && typeof state.from === 'string') {
    return state.from.startsWith('/login') ? '/' : state.from;
  }
  return '/';
}

export function LoginPage() {
  const { login } = useAdmin();
  // Applies the stored light/dark theme, since this page renders outside Layout.
  useColorScheme();
  const t = useStrings(strings);
  const { toggle: toggleLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!login(pin)) {
      setError(t.wrong);
      setPin('');
      return;
    }
    navigate(redirectTarget(location.state), { replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <Card className="w-full max-w-sm">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1 text-center">
            <p className="text-2xl font-black tracking-[0.15em] text-amber-400 sm:text-3xl">NOME GAMES</p>
            <h1 className="text-lg font-semibold text-slate-100">{t.heading}</h1>
          </div>
          <Input
            id="admin-pin"
            label={t.password}
            type="password"
            autoComplete="current-password"
            value={pin}
            onChange={(event) => {
              setPin(event.target.value);
              setError(undefined);
            }}
            error={error}
            autoFocus
          />
          <Button type="submit" disabled={pin.length === 0}>
            {t.submit}
          </Button>
          <Button variant="ghost" size="sm" onClick={toggleLanguage}>
            {t.switchLanguage}
          </Button>
        </form>
      </Card>
    </div>
  );
}
