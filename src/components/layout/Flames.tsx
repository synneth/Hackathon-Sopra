const FLAME_COUNT = 28;

const flames = Array.from({ length: FLAME_COUNT }, (_, index) => ({
  delay: `${(index * 137) % 1000}ms`,
  duration: `${900 + ((index * 271) % 700)}ms`,
  size: index % 3 === 0 ? 'text-5xl sm:text-6xl' : index % 3 === 1 ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl',
}));

export function Flames() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 h-28 overflow-hidden sm:h-36">
      <div className="absolute inset-0 animate-glow bg-gradient-to-t from-red-600/70 via-orange-500/30 to-transparent motion-reduce:animate-none" />
      <div className="absolute inset-x-0 -bottom-2 flex items-end justify-between gap-1 px-1">
        {flames.map((flame, index) => (
          <span
            key={index}
            className={`inline-block origin-bottom animate-flicker select-none leading-none motion-reduce:animate-none ${flame.size}`}
            style={{ animationDelay: flame.delay, animationDuration: flame.duration }}
          >
            🔥
          </span>
        ))}
      </div>
    </div>
  );
}
