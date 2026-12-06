import React, { useId } from 'react';

interface SafeHerLogoProps {
  className?: string;
}

export const SafeHerLogo: React.FC<SafeHerLogoProps> = ({ className = 'w-10 h-10' }) => {
  const uid = useId().replace(/:/g, '');
  const ivoryId = `sh-ivory-${uid}`;
  const redId = `sh-red-${uid}`;
  const sheenId = `sh-sheen-${uid}`;
  const creamId = `sh-cream-${uid}`;
  const badgeClipId = `sh-badge-${uid}`;
  const shieldClipId = `sh-shield-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label="SafeHer Logo"
    >
      <defs>
        <linearGradient id={ivoryId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECE7E2" />
        </linearGradient>
        <linearGradient id={redId} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#E26248" />
          <stop offset="50%" stopColor="#CB4B39" />
          <stop offset="100%" stopColor="#9A2D1E" />
        </linearGradient>
        <linearGradient id={sheenId} x1="0" y1="0" x2="0.8" y2="0.85">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={creamId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDFB" />
          <stop offset="100%" stopColor="#FCE4DC" />
        </linearGradient>
        <clipPath id={badgeClipId}>
          <rect x="18" y="18" width="164" height="164" rx="34" />
        </clipPath>
        <clipPath id={shieldClipId}>
          <path d="M100,51 L138,65 L138,100 C138,124 121,142 100,149 C79,142 62,124 62,100 L62,65 Z" />
        </clipPath>
      </defs>

      <rect
        x="6"
        y="6"
        width="188"
        height="188"
        rx="44"
        fill={`url(#${ivoryId})`}
        stroke="#E5DFD9"
        strokeWidth="1.5"
      />
      <rect x="18" y="18" width="164" height="164" rx="34" fill={`url(#${redId})`} />

      <g clipPath={`url(#${badgeClipId})`} fill="none" stroke="#FFF6F2">
        <circle cx="100" cy="100" r="54" strokeWidth="2" strokeOpacity="0.22" />
        <circle cx="100" cy="100" r="69" strokeWidth="2" strokeOpacity="0.14" />
        <circle cx="100" cy="100" r="84" strokeWidth="1.8" strokeOpacity="0.08" />
      </g>

      <path
        d="M100,51 L138,65 L138,100 C138,124 121,142 100,149 C79,142 62,124 62,100 L62,65 Z"
        fill={`url(#${sheenId})`}
      />

      <g clipPath={`url(#${shieldClipId})`}>
        <path
          fill={`url(#${creamId})`}
          d="M102,65 C112,65 120,70 122,78 L123,83 L128,93.5 C128.5,95 127.2,96.2 125.2,96.5 L126.2,98.8 L124.8,100.2 L126,102.2 C125.6,104 124.6,105.5 124.5,108.5 C124.2,111.5 120.5,113.8 116,114.8 C115.2,123 116.5,134 121,147 L93,149 C96,133 98,118 97,104 C96,92 98,78 102,65 Z"
        />
        <path
          fill="#C94533"
          fillOpacity="0.32"
          d="M102,65 C106,74 106,86 102,99 C97,114 95,129 94,148 L91,148 C93,125 94,104 97,85 C98,76 100,69 102,65 Z"
        />
        <path
          fill={`url(#${creamId})`}
          d="M106,66 C87,74 75,97 68,125 C77,103 89,84 106,73 Z"
        />
        <path
          fill={`url(#${creamId})`}
          fillOpacity="0.92"
          d="M104,80 C88,92 78,112 73,134 C82,115 92,99 104,87 Z"
        />
      </g>

      <path
        d="M100,45 L144,61 L144,101 C144,129 124,149 100,157 C76,149 56,129 56,101 L56,61 Z"
        fill="none"
        stroke="#FFFDFB"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M100,51 L138,65 L138,100 C138,124 121,142 100,149 C79,142 62,124 62,100 L62,65 Z"
        fill="none"
        stroke="#FFFDFB"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeOpacity="0.92"
      />
    </svg>
  );
};
