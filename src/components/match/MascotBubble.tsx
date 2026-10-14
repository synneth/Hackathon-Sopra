import { useEffect, useRef, useState } from 'react';
import { getMascotComment } from './mascotComments';
import { subscribeResult } from './mascotEvents';

const VISIBLE_MS = 3000;

type Shown = { id: number; text: string };

// Listens for saved results and shows one comment at a time. Only mounted when the language is Norwegian.
export function MascotBubble() {
  const [shown, setShown] = useState<Shown | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const counter = useRef(0);

  useEffect(() => {
    const unsubscribe = subscribeResult(({ tournament, match, scoreA, scoreB, finished }) => {
      // The winner effect has priority
      if (finished) {
        return;
      }
      const isDraw = scoreA === scoreB;
      const seedOf = (id: string | null) => tournament.participants.find((p) => p.id === id)?.seed ?? null;
      const aWon = scoreA > scoreB;
      const text = getMascotComment({
        scoreA,
        scoreB,
        isDraw,
        winnerSeed: isDraw ? null : seedOf(aWon ? match.participantAId : match.participantBId),
        loserSeed: isDraw ? null : seedOf(aWon ? match.participantBId : match.participantAId),
      });

      window.clearTimeout(timer.current);
      counter.current += 1;
      setShown({ id: counter.current, text });
      timer.current = window.setTimeout(() => setShown(null), VISIBLE_MS);
    });

    return () => {
      unsubscribe();
      window.clearTimeout(timer.current);
    };
  }, []);

  if (!shown) {
    return null;
  }

  return (
    <div key={shown.id} role="status" className="pointer-events-none fixed bottom-4 right-4 z-40 flex items-end gap-2">
      <p className="max-w-56 rounded-2xl rounded-br-sm border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 shadow-lg">
        {shown.text}
      </p>
      <span className="inline-block text-5xl motion-safe:animate-bounce" aria-hidden="true">
        🐻
      </span>
    </div>
  );
}
