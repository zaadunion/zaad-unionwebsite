import { useState } from 'react';
import { sanitizeUrl } from '@/src/lib/validation';

interface UnionLogoProps {
  logoUrl?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  transparentBg?: boolean;
  textClassName?: string;
  logoClassName?: string;
  imgClassName?: string;
}

export function UnionLogo({
  logoUrl,
  name = 'ZAAD Students Union',
  size = 'md',
  showText = true,
  transparentBg = false,
  textClassName = 'text-sm sm:text-base',
  logoClassName,
  imgClassName = 'h-full w-auto max-w-full object-contain',
}: UnionLogoProps) {
  const [imgError, setImgError] = useState(false);
  const safeLogo = sanitizeUrl(logoUrl);
  const dimClass =
    logoClassName ?? (size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10');

  return (
    <div className="flex items-center gap-3 shrink-0">
      {safeLogo && !imgError ? (
        <div
          className={`${dimClass} relative flex items-center justify-center ${
            transparentBg ? 'bg-transparent p-0' : 'overflow-hidden rounded-xl bg-white/95 p-1'
          }`}
        >
          <img
            src={safeLogo}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={imgClassName}
          />
        </div>
      ) : (
        <svg
          className={`${dimClass} shrink-0`}
          viewBox="0 0 120 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Tilted Dark Charcoal Accent Diamond */}
          <rect x="60" y="6" width="14" height="14" rx="2" transform="rotate(45 60 6)" fill="#51C4E5" />
          {/* Royal Blue Interlocking Ribbon */}
          <path
            d="M34 26C19 26 10 36 10 49C10 62 20 71 34 71C45 71 53 63 60 54C67 45 75 37 86 37C96 37 104 44 104 53C104 62 96 69 86 69C77 69 70 64 65 58"
            stroke="#327DBB"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Bright Cyan Secondary Ribbon Arc */}
          <path
            d="M64 40C71 31 79 25 89 25C101 25 110 35 110 48"
            stroke="#51C4E5"
            strokeWidth="11"
            strokeLinecap="round"
          />
        </svg>
      )}
      {showText && (
        <span className={`font-display ${textClassName} font-bold tracking-tight whitespace-nowrap`}>
          {name}
        </span>
      )}
    </div>
  );
}
