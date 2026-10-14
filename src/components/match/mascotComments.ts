export type MascotSituation = 'surprise' | 'draw' | 'shutout' | 'crushing' | 'close' | 'neutral';

export type MascotInput = {
  scoreA: number;
  scoreB: number;
  isDraw: boolean;
  winnerSeed?: number | null; // 1 = best seed. Optional: without seeds there are no surprises
  loserSeed?: number | null;
};

export const mascotCommentsBySituation: Record<MascotSituation, string[]> = {
  surprise: [
    'Sjokk! Det var ikke i manus.',
    'David slo Goliat, og det med stil!',
    'Favoritten fikk seg en liten overraskelse.',
    'Det ante jeg ikke! Fantastisk!',
  ],
  draw: [
    'Ingen vinnere, bare venner.',
    'Poengdeling, så ingen går sultne hjem.',
    'Uavgjort! Alle vinner litt.',
    'Delt pott, delt glede.',
  ],
  shutout: [
    'Null poeng? Det svir litt, men neste gang går det bedre!',
    'Nullen sto på tavla hele kampen.',
    'Det ble en tørr dag på kontoret.',
    'Tomt for poeng, men fortsatt full av humør, håper jeg.',
  ],
  crushing: [
    'Det der var ikke en kamp, det var en leksjon!',
    'For en klasseforskjell i dag!',
    'Den var avgjort lenge før slutt.',
    'Skikkelig fest på den ene siden!',
  ],
  close: [
    'Neglene er spist opp!',
    'Så jevnt at jeg glemte å blunke.',
    'Ett poeng! Hjertet mitt banker.',
    'Nervepirrende, akkurat slik vi liker det.',
  ],
  neutral: [
    'Resultat registrert. Videre!',
    'Fin kamp! Hvem er neste?',
    'Notert! Du er en habil sekretær.',
    'Så var det gjort. Hva skjer nå?',
  ],
};

export function getMascotSituation(input: MascotInput): MascotSituation {
  const { scoreA, scoreB, isDraw, winnerSeed, loserSeed } = input;
  const high = Math.max(scoreA, scoreB);
  const low = Math.min(scoreA, scoreB);
  const diff = high - low;

  // A winner with a clearly worse (higher number) seed than the loser is a surprise
  if (!isDraw && typeof winnerSeed === 'number' && typeof loserSeed === 'number' && winnerSeed - loserSeed >= 2) {
    return 'surprise';
  }
  if (isDraw) {
    return 'draw';
  }
  if (low === 0 && high > 0) {
    return 'shutout';
  }
  if (diff >= 3 || (low > 0 && high >= low * 2 && diff >= 2)) {
    return 'crushing';
  }
  if (diff === 1) {
    return 'close';
  }
  return 'neutral';
}

export function getMascotComment(input: MascotInput, random: () => number = Math.random): string {
  const options = mascotCommentsBySituation[getMascotSituation(input)];
  return options[Math.floor(random() * options.length)];
}
