import React from 'react';

interface WalletLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom SVG wallet emblem inspired by the Syria Cash brand mockup:
 * deep emerald wallet body, curved Syrian flag front panel (green / white with 3 red stars / black),
 * and silver-studded side clasp.
 */
export const WalletLogo: React.FC<WalletLogoProps> = ({ size = 56, className = '' }) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-md"
      >
        <defs>
          <linearGradient id="sc-wallet-bg" x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#19D879" />
            <stop offset="52%" stopColor="#008B45" />
            <stop offset="100%" stopColor="#003D28" />
          </linearGradient>
          <linearGradient id="sc-wallet-sheen" x1="20" y1="16" x2="86" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <clipPath id="sc-flag-clip">
            <rect x="17" y="39" width="84" height="58" rx="14" />
          </clipPath>
        </defs>

        {/* Rounded square badge container */}
        <rect
          x="4"
          y="4"
          width="112"
          height="112"
          rx="28"
          fill="url(#sc-wallet-bg)"
          stroke="rgba(255,255,255,0.82)"
          strokeWidth="3"
        />

        {/* Back wallet flap */}
        <path
          d="M22 41C22 31.5 29.5 24 39 24H82C89.5 24 96 30.2 96 37.8V45H22V41Z"
          fill="#004D32"
          stroke="#72F2B0"
          strokeOpacity="0.45"
          strokeWidth="2"
        />

        {/* Syrian flag front wallet body */}
        <g clipPath="url(#sc-flag-clip)">
          {/* Green top stripe */}
          <rect x="17" y="39" width="84" height="19.5" fill="#007A3D" />
          {/* White middle stripe */}
          <rect x="17" y="58.5" width="84" height="19.5" fill="#F8FAF9" />
          {/* Black bottom stripe */}
          <rect x="17" y="78" width="84" height="19" fill="#131917" />

          {/* Three 5-pointed red stars */}
          <polygon
            points="39,62.5 40.6,66.7 45.1,66.7 41.5,69.3 42.9,73.5 39,70.9 35.1,73.5 36.5,69.3 32.9,66.7 37.4,66.7"
            fill="#E53935"
          />
          <polygon
            points="59,62.5 60.6,66.7 65.1,66.7 61.5,69.3 62.9,73.5 59,70.9 55.1,73.5 56.5,69.3 52.9,66.7 57.4,66.7"
            fill="#E53935"
          />
          <polygon
            points="79,62.5 80.6,66.7 85.1,66.7 81.5,69.3 82.9,73.5 79,70.9 75.1,73.5 76.5,69.3 72.9,66.7 77.4,66.7"
            fill="#E53935"
          />

          {/* Subtle curved sheen */}
          <path d="M17 39H101V64C76 54 44 54 17 65V39Z" fill="url(#sc-wallet-sheen)" />
        </g>

        {/* Wallet outline border */}
        <rect
          x="17"
          y="39"
          width="84"
          height="58"
          rx="14"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="2.5"
        />

        {/* Side wallet clasp */}
        <rect
          x="83"
          y="59"
          width="23"
          height="18"
          rx="9"
          fill="#006A35"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <circle cx="92" cy="68" r="3.6" fill="#E8FFF3" />
      </svg>
    </div>
  );
};

export const SyriaCashPromoBanner: React.FC = () => {
  return (
    <section
      aria-label="سوريا كاش — أسرع، أسهل، أكثر أماناً"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#003D28] via-[#066941] to-[#0D8A56] text-white border border-[#003D28]/15"
    >
      {/* Decorative architectural citadel skyline silhouette */}
      <svg
        viewBox="0 0 640 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
        aria-hidden="true"
        preserveAspectRatio="xMidYMax slice"
      >
        <path
          d="M0 160V122H28V104H44V122H68V94H82V82H96V94H110V122H144V100H168V122H212V86H226V64H246V48H258V64H272V86H294V122H346V104H368V122H420V92H448V122H492V106H516V122H568V96H598V122H640V160H0Z"
          fill="#FFFFFF"
        />
        <circle cx="540" cy="36" r="64" fill="#19D879" fillOpacity="0.28" />
      </svg>

      {/* Flag ribbon accent on the left side (RTL end) */}
      <div className="relative z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5">
        <div className="space-y-1">
          <p className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
            سوريا كاش
          </p>
          <p className="text-sm text-emerald-100 font-medium">
            أسرع .. أسهل .. أكثر أماناً بالليرة السورية الجديدة
          </p>
        </div>

        <div
          className="shrink-0 w-16 sm:w-20 h-11 sm:h-12 rounded-lg overflow-hidden border border-white/60 shadow-sm flex flex-col"
          aria-hidden="true"
        >
          <div className="flex-1 bg-[#007A3D]" />
          <div className="flex-1 bg-white flex items-center justify-center gap-1.5">
            <span className="text-[#E53935] text-[9px] leading-none">★</span>
            <span className="text-[#E53935] text-[9px] leading-none">★</span>
            <span className="text-[#E53935] text-[9px] leading-none">★</span>
          </div>
          <div className="flex-1 bg-[#141A18]" />
        </div>
      </div>
    </section>
  );
};
