import React from 'react';

interface BrandMarkProps {
  logoUrl?: string;
  siteName?: string;
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  siteName = 'ULC İŞ GÜVENLİĞİ',
  compact = false,
}) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M32 3L61 32L32 61L3 32L32 3Z"
          fill="#F59E0B"
          stroke="#0F172A"
          strokeWidth="3.2"
        />
        <path
          d="M18 36C18 26.5 24 20 32 20C40 20 46 26.5 46 36H18Z"
          fill="#0F172A"
        />
        <rect x="14" y="36" width="36" height="4.5" rx="2" fill="#0F172A" />
        <path d="M29 20.5H35V34H29V20.5Z" fill="#F59E0B" />
      </svg>
      <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap">
        {siteName}
      </span>
    </span>
  );
};
