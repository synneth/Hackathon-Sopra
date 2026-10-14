// Eies av rolle A. Se AGENTS.md.

import { Link } from 'react-router';
import { useStrings } from '../hooks/useLanguage';
import type { Translations } from '../lib/i18n';

const strings: Translations<{ title: string; home: string }> = {
  no: { title: 'Siden finnes ikke', home: 'Til forsiden' },
  en: { title: 'Page not found', home: 'Back to the front page' },
};

export function NotFoundPage() {
  const t = useStrings(strings);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold text-amber-400">{t.title}</h1>
      <Link
        to="/"
        className="w-fit rounded-md text-amber-400 underline hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        {t.home}
      </Link>
    </section>
  );
}
