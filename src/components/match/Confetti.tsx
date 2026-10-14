import { useEffect, useRef } from 'react';

type ConfettiProps = {
  onDone: () => void;
};

const EMOJIS = ['🎉', '🏆', '✨', '🥇'];
const PARTICLE_COUNT = 50;
const MAX_DELAY_MS = 1200;
const MIN_DURATION_MS = 2500;
const DURATION_SPREAD_MS = 1000;
const CLEANUP_MS = 5000; // MAX_DELAY_MS + MIN_DURATION_MS + DURATION_SPREAD_MS is 4.7 s

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// Emoji rain over the whole screen. Removes itself after ~5 seconds.
export function Confetti({ onDone }: ConfettiProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    // Respect reduced motion: show no rain, only the winner banner
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDoneRef.current();
      return undefined;
    }

    const animations: Animation[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const particle = document.createElement('span');
      particle.textContent = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
      particle.className = 'absolute top-0 select-none';
      particle.style.left = `${randomBetween(0, 100)}%`;
      particle.style.fontSize = `${Math.round(randomBetween(20, 44))}px`;
      container.appendChild(particle);

      const drift = randomBetween(-15, 15); // sideways, in vw
      const rotation = randomBetween(-540, 540);
      animations.push(
        particle.animate(
          [
            { transform: 'translate3d(0, -12vh, 0) rotate(0deg)', opacity: 1 },
            { transform: `translate3d(${drift}vw, 112vh, 0) rotate(${rotation}deg)`, opacity: 1 },
          ],
          {
            duration: randomBetween(MIN_DURATION_MS, MIN_DURATION_MS + DURATION_SPREAD_MS),
            delay: randomBetween(0, MAX_DELAY_MS),
            easing: 'cubic-bezier(0.3, 0.1, 0.6, 1)',
            fill: 'both',
          },
        ),
      );
    }

    const timer = window.setTimeout(() => onDoneRef.current(), CLEANUP_MS);

    return () => {
      window.clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
      container.replaceChildren();
    };
  }, []);

  return <div ref={containerRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden" />;
}
