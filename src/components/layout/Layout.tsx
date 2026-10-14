import { Link, Outlet } from 'react-router';
import { useDramaticMode } from '../../hooks/useDramaticMode';
import { Button } from '../ui/Button';

const linkClass =
  'rounded-md text-slate-100 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900';

export function Layout() {
  const { dramatic, toggle } = useDramaticMode();

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 ${dramatic ? 'uppercase [&_button]:uppercase [&_input]:uppercase [&_textarea]:uppercase [&_select]:uppercase' : ''}`}>
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <Link
            to="/"
            className="rounded-md text-xl font-black tracking-wide text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            NOME GAMES
          </Link>
          <div className="flex flex-wrap items-center gap-4">
            <nav className="flex gap-4 text-sm font-medium">
              <Link to="/" className={linkClass}>
                Turneringer
              </Link>
              <Link to="/new" className={linkClass}>
                Ny turnering
              </Link>
            </nav>
            <Button variant={dramatic ? 'primary' : 'secondary'} size="sm" aria-pressed={dramatic} onClick={toggle}>
              Dramatic mode: {dramatic ? 'på' : 'av'}
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
