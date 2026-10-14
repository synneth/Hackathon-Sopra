import { useEffect, useState } from 'react';
import type { Tournament } from '../types';
import { repository } from '../store';

export function useTournament(id: string | undefined): { tournament: Tournament | null; loading: boolean } {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = () => {
      if (!id) {
        if (!active) return;
        setTournament(null);
        setLoading(false);
        return;
      }
      void repository.get(id).then((value) => {
        if (!active) return;
        setTournament(value);
        setLoading(false);
      });
    };

    load();
    const unsubscribe = repository.subscribe(load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [id]);

  return { tournament, loading };
}
