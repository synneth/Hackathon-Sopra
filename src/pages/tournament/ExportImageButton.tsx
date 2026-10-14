import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import type { FormatEngine, Standing, Tournament } from '../../types';
import { downloadBlob, imageFileName, loadEmbeddedFont, resolvePalette, svgToPngBlob, tournamentToSvg } from './exportImage';

type ExportImageButtonProps = {
  tournament: Tournament;
  engine: FormatEngine;
  standings: Standing[];
};

// On phones/tablets, open the share sheet when the browser supports sharing files.
async function tryShare(file: File, title: string): Promise<'shared' | 'cancelled' | 'unsupported'> {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch || typeof navigator.canShare !== 'function' || !navigator.canShare({ files: [file] })) {
    return 'unsupported';
  }
  try {
    await navigator.share({ files: [file], title });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    return 'unsupported';
  }
}

export function ExportImageButton({ tournament, engine, standings }: ExportImageButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setError(null);
    try {
      const fontCss = await loadEmbeddedFont();
      const blob = await svgToPngBlob(tournamentToSvg(tournament, engine, standings, resolvePalette(), fontCss));
      const fileName = imageFileName(tournament.name);
      const shared = await tryShare(new File([blob], fileName, { type: 'image/png' }), tournament.name);
      if (shared === 'unsupported') downloadBlob(blob, fileName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunne ikke lage bildet.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant="secondary" size="sm" onClick={() => void handleClick()} disabled={busy}>
        {busy ? 'Lager bilde…' : 'Lagre som bilde'}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
