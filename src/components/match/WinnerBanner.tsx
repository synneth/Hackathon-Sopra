import { useStrings } from '../../hooks/useLanguage';
import type { Translations } from '../../lib/i18n';

type WinnerBannerProps = {
  name: string;
};

const strings: Translations<{ winner: string }> = {
  no: { winner: 'Vinner' },
  en: { winner: 'Winner' },
};

export function WinnerBanner({ name }: WinnerBannerProps) {
  const t = useStrings(strings);
  return (
    <div className="rounded-xl border border-emerald-700 bg-emerald-950 px-6 py-5 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-400">{t.winner}</p>
      <p className="mt-1 text-3xl font-black text-emerald-200 sm:text-4xl">
        <span className="inline-block motion-safe:animate-bounce" aria-hidden="true">
          🏆
        </span>{' '}
        {name}
      </p>
    </div>
  );
}
