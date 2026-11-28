import { useEffect, useState } from 'react';

const BARS = [0.35, 0.6, 0.85, 1, 0.8, 0.55, 0.4, 0.7, 0.95, 0.65, 0.45, 0.75, 0.5, 0.3];

export function Waveform({ active, level = 0.7, bars = 28 }: { active: boolean; level?: number; bars?: number }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((t) => t + 1), 90);
    return () => clearInterval(id);
  }, [active]);

  const count = Math.min(bars, BARS.length * 2);
  return (
    <div className="flex h-10 items-center justify-center gap-[3px]" aria-hidden>
      {Array.from({ length: count }).map((_, i) => {
        const base = BARS[i % BARS.length];
        const wave = active ? Math.abs(Math.sin((i * 0.9 + tick) * 0.8)) : 0.08;
        const h = active ? Math.max(0.12, base * wave * (0.6 + level * 0.6)) : 0.08;
        return (
          <span
            key={i}
            className="w-[3px] rounded-full bg-gradient-to-t from-electric-500 to-violet-400 transition-all duration-100"
            style={{ height: `${h * 100}%` }}
          />
        );
      })}
    </div>
  );
}
