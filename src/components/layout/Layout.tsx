import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAdmin } from '../../hooks/useAdmin';
import { useColorScheme } from '../../hooks/useColorScheme';
import { useDramaticMode } from '../../hooks/useDramaticMode';
import { Button } from '../ui/Button';
import { Flames } from './Flames';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900';

function navClass({ isActive }: { isActive: boolean }): string {
  return `rounded-full px-4 py-1.5 font-semibold uppercase tracking-wide transition ${focusRing} ${
    isActive ? 'bg-amber-400 text-slate-900' : 'text-slate-100 hover:text-amber-400'
  }`;
}

export function Layout() {
  const { dramatic, toggle } = useDramaticMode();
  const { scheme, toggle: toggleScheme } = useColorScheme();
  const { logout } = useAdmin();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 ${dramatic ? 'uppercase [&_button]:uppercase [&_input]:uppercase [&_textarea]:uppercase [&_select]:uppercase' : ''}`}>
      <header className="bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <Link
            to="/"
            className={`rounded-md text-2xl font-black tracking-[0.15em] text-amber-400 sm:text-3xl ${focusRing}`}
          >
            NOME GAMES
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <nav className="flex gap-1 text-sm">
              <NavLink to="/" end className={navClass}>
                Turneringer
              </NavLink>
              <NavLink to="/new" className={navClass}>
                Ny turnering
              </NavLink>
            </nav>
            <Button variant="ghost" size="sm" aria-pressed={scheme === 'light'} onClick={toggleScheme}>
              {scheme === 'light' ? '🌙 Mørk modus' : '☀️ Lys modus'}
            </Button>
            <Button variant={dramatic ? 'primary' : 'secondary'} size="sm" aria-pressed={dramatic} onClick={toggle}>
              Dramatic mode: {dramatic ? 'på' : 'av'}
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              Logg ut
            </Button>
          </div>
        </div>
        <div className="h-1 bg-amber-400" />
      </header>
      <main className={`mx-auto w-full max-w-6xl px-4 py-10 ${dramatic ? 'pb-40' : ''}`}>
        <Outlet />
      </main>
      {dramatic ? <Flames /> : null}
    </div>
  );
}
