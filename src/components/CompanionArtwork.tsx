import React from 'react';
import { CompanionId } from '../types/game';

interface CompanionArtworkProps {
  id: CompanionId;
  size?: number;
  locked?: boolean;
  className?: string;
}

export const CompanionArtwork: React.FC<CompanionArtworkProps> = ({
  id,
  size = 56,
  locked = false,
  className = '',
}) => {
  const opacityClass = locked ? 'opacity-35 grayscale' : 'opacity-100';

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${opacityClass} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {id === 'nautilus_drone' && (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
          <ellipse cx="32" cy="34" rx="20" ry="14" fill="#0e293b" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="32" cy="34" r="7" fill="#082f49" stroke="#7dd3fc" strokeWidth="2" />
          <circle cx="34" cy="32" r="2.2" fill="#bae6fd" />
          <path d="M24 20 L40 20 L37 14 L27 14 Z" fill="#164e63" stroke="#38bdf8" strokeWidth="1.5" />
          <path d="M10 34 L16 30 L16 38 Z" fill="#38bdf8" />
          <line x1="32" y1="14" x2="32" y2="8" stroke="#7dd3fc" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="32" cy="7" r="2" fill="#38bdf8" />
          <path d="M46 31 L55 29 M46 37 L55 39" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </svg>
      )}

      {id === 'biolum_jelly' && (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
          <path
            d="M14 32 C14 16, 50 16, 50 32 C44 35, 38 33, 32 35 C26 33, 20 35, 14 32 Z"
            fill="#0c4a6e"
            fillOpacity="0.85"
            stroke="#2dd4bf"
            strokeWidth="2"
          />
          <path d="M22 28 C25 21, 39 21, 42 28" stroke="#99f6e4" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
          <circle cx="28" cy="26" r="1.8" fill="#5eead4" />
          <circle cx="36" cy="26" r="1.8" fill="#5eead4" />
          <path d="M21 34 C19 43, 23 49, 20 56" stroke="#2dd4bf" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M29 35 C30 44, 27 50, 29 58" stroke="#5eead4" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M36 35 C34 43, 38 49, 36 57" stroke="#2dd4bf" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M43 34 C45 42, 41 48, 44 55" stroke="#5eead4" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}

      {id === 'angler_scout' && (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
          <path
            d="M16 36 C16 24, 30 20, 44 26 C50 29, 52 38, 46 43 C36 49, 18 46, 16 36 Z"
            fill="#1e1b4b"
            stroke="#818cf8"
            strokeWidth="2"
          />
          <path d="M16 36 L8 29 L10 43 Z" fill="#4f46e5" stroke="#818cf8" strokeWidth="1.5" />
          <path d="M34 22 C37 11, 47 10, 52 17" stroke="#a5b4fc" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="53" cy="19" r="3.6" fill="#fbbf24" />
          <circle cx="53" cy="19" r="6" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="38" cy="32" r="3" fill="#e0e7ff" />
          <circle cx="39" cy="32" r="1.4" fill="#0f172a" />
          <path d="M38 41 L42 38 L45 41 L48 39" stroke="#e0e7ff" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )}

      {id === 'bathyscaphe_mk2' && (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
          <rect x="14" y="16" width="36" height="14" rx="6" fill="#0f293a" stroke="#34d399" strokeWidth="2" />
          <circle cx="32" cy="40" r="13" fill="#0b1f2e" stroke="#34d399" strokeWidth="2" />
          <circle cx="32" cy="40" r="6.5" fill="#064e3b" stroke="#6ee7b7" strokeWidth="1.6" />
          <line x1="20" y1="30" x2="20" y2="16" stroke="#34d399" strokeWidth="1.5" />
          <line x1="44" y1="30" x2="44" y2="16" stroke="#34d399" strokeWidth="1.5" />
          <rect x="24" y="53" width="16" height="3.5" rx="1.5" fill="#34d399" />
          <circle cx="24" cy="23" r="2" fill="#6ee7b7" />
          <circle cx="40" cy="23" r="2" fill="#6ee7b7" />
        </svg>
      )}

      {id === 'void_leviathan' && (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
          <path
            d="M10 34 C16 20, 34 18, 48 25 C55 29, 56 36, 48 41 C34 48, 16 46, 10 34 Z"
            fill="#022c22"
            stroke="#6ee7b7"
            strokeWidth="2"
          />
          <path d="M10 34 L4 24 L8 34 L4 44 Z" fill="#065f46" stroke="#6ee7b7" strokeWidth="1.5" />
          <path d="M24 22 L28 12 L34 21" fill="#065f46" stroke="#6ee7b7" strokeWidth="1.5" />
          <circle cx="42" cy="30" r="2.6" fill="#34d399" />
          <circle cx="24" cy="33" r="1.4" fill="#a7f3d0" />
          <circle cx="30" cy="35" r="1.4" fill="#a7f3d0" />
          <circle cx="36" cy="36" r="1.4" fill="#a7f3d0" />
          <path d="M20 44 L25 53 L30 45" stroke="#34d399" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
};
