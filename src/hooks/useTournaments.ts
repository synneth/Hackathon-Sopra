import { useEffect, useState } from 'react';
import type { Tournament } from '../types';
import { repository } from '../store';

export function useTournaments(): { tournaments: Tournament[]; loading: boolean } {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = () => {
      void repository.list().then((list) => {
        if (!active) return;
        setTournaments(list);
        setLoading(false);
      });
    };

    load();
    const unsubscribe = repository.subscribe(load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { tournaments, loading };
}
