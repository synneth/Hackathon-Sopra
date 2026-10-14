// Eies av rolle A. Se AGENTS.md.

import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold text-amber-400">Siden finnes ikke</h1>
      <Link
        to="/"
        className="w-fit rounded-md text-amber-400 underline hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        Til forsiden
      </Link>
    </section>
  );
}
