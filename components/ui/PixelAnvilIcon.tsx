import React from 'react';

interface PixelAnvilIconProps {
  size?: number;
  animated?: boolean;
}

export function PixelAnvilIcon({ size = 48, animated = false }: PixelAnvilIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      className={animated ? 'animate-anvil-idle' : ''}
      aria-hidden="true"
    >
      <rect x="3" y="2" width="1" height="1" fill="#ffd780" />
      <rect x="12" y="1" width="1" height="1" fill="#ffd780" />
      <rect x="10" y="3" width="1" height="1" fill="#99ff88" />
      <rect x="2" y="5" width="12" height="2" fill="#a7b1c1" />
      <rect x="3" y="5" width="10" height="1" fill="#ffffff" />
      <rect x="1" y="6" width="2" height="1" fill="#7ee4e3" />
      <rect x="5" y="7" width="6" height="3" fill="#6b7280" />
      <rect x="6" y="7" width="4" height="3" fill="#8b95a5" />
      <rect x="3" y="10" width="10" height="2" fill="#a7b1c1" />
      <rect x="2" y="12" width="12" height="2" fill="#4b5563" />
      <rect x="2" y="14" width="12" height="1" fill="#111218" />
    </svg>
  );
}