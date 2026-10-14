import { useCallback, useEffect, useRef, useState } from 'react';
import type { TournamentStatus } from '../../types';

type Seen = { id: string | undefined; status: TournamentStatus };

// True only when the tournament goes from "not finished" to "finished" while the user is on the page.
// Opening or reloading an already finished tournament does not celebrate.
export function useWinnerCelebration(
  tournamentId: string | undefined,
  status: TournamentStatus | undefined,
): { celebrate: boolean; stop: () => void } {
  const seen = useRef<Seen | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (status === undefined) {
      return;
    }
    const previous = seen.current;
    // Compare only within the same tournament, so switching tournaments never triggers it
    if (previous && previous.id === tournamentId && previous.status !== 'finished' && status === 'finished') {
      setCelebrate(true);
    }
    seen.current = { id: tournamentId, status };
  }, [tournamentId, status]);

  const stop = useCallback(() => setCelebrate(false), []);

  return { celebrate, stop };
}
