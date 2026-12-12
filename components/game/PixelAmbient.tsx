import React from 'react';

const COLORS = ['#ffd780', '#ff8a4c', '#7ee4e3', '#99ff88'];

// Fixed values (no Math.random) so the server and the browser render the same HTML.
const EMBERS = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: i % 3 === 0 ? 6 : 4,
  duration: 9 + ((i * 5) % 9),
  delay: -((i * 7) % 16),
  drift: ((i * 13) % 50) - 25,
  color: COLORS[i % COLORS.length],
}));

/** Slow embers rising from the forge, behind all content. Hidden for reduced motion. */
export function PixelAmbient() {
  return (
    <div className="pf-ambient" aria-hidden="true">
      {EMBERS.map((e, i) => (
        <span
          key={i}
          className="pf-ember"
          style={
            {
              left: `${e.left}%`,
              width: e.size,
              height: e.size,
              backgroundColor: e.color,
              animationDuration: `${e.duration}s`,
              animationDelay: `${e.delay}s`,
              '--drift': `${e.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
