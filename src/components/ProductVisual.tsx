import React, { useState } from 'react';
import { SvgProductKind } from '../types/store';

interface ProductVisualProps {
  image?: string;
  svgKind: SvgProductKind;
  accentHex?: string;
  alt: string;
  angle?: 'studio' | 'front' | 'detail';
  className?: string;
  darkBg?: boolean;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  image,
  svgKind,
  accentHex = '#064438',
  alt,
  angle = 'studio',
  className = '',
  darkBg = false,
}) => {
  const [imgError, setImgError] = useState(false);

  const showGeneratedPhoto = Boolean(image) && !imgError && angle === 'studio';

  if (showGeneratedPhoto && image) {
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`}>
        <img
          src={image}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
    );
  }

  const transformStyle =
    angle === 'front'
      ? 'scale(1.06) rotate(-3deg)'
      : angle === 'detail'
      ? 'scale(1.24) translateY(-4%)'
      : 'scale(1)';

  const bgGradient = darkBg
    ? 'radial-gradient(circle at 50% 45%, #0B5949 0%, #032C25 78%)'
    : angle === 'detail'
    ? 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #EAEFE6 85%)'
    : 'radial-gradient(circle at 50% 40%, #FFFFFF 0%, #EDF1EA 82%)';

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none ${className}`}
      style={{ background: bgGradient }}
      aria-label={alt}
    >
      {/* Subtle architectural plinth shadow */}
      <div
        className="absolute bottom-[13%] w-[56%] h-[8%] rounded-full blur-md opacity-25 pointer-events-none"
        style={{ background: darkBg ? '#000000' : '#032C25' }}
      />
      {/* Soft lime rim aura */}
      <div
        className="absolute w-[62%] h-[62%] rounded-full opacity-20 blur-2xl pointer-events-none"
        style={{
          background:
            angle === 'detail'
              ? 'radial-gradient(circle, #C7FF45 0%, transparent 70%)'
              : `radial-gradient(circle, ${accentHex} 0%, transparent 72%)`,
        }}
      />

      <svg
        viewBox="0 0 240 190"
        className="relative w-[78%] h-[78%] transition-transform duration-500 ease-out group-hover:scale-105"
        style={{ transform: transformStyle }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`grad-${svgKind}-${angle}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accentHex} />
            <stop offset="100%" stopColor="#0B1F1B" />
          </linearGradient>
          <linearGradient id={`metal-${svgKind}-${angle}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E4E9E5" />
            <stop offset="50%" stopColor="#AEB8B3" />
            <stop offset="100%" stopColor="#65736E" />
          </linearGradient>
          <linearGradient id={`lime-${svgKind}-${angle}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D8FF79" />
            <stop offset="100%" stopColor="#9ED922" />
          </linearGradient>
        </defs>

        {renderSvgBody(svgKind, accentHex, `grad-${svgKind}-${angle}`, `metal-${svgKind}-${angle}`, `lime-${svgKind}-${angle}`)}
      </svg>
    </div>
  );
};

function renderSvgBody(
  kind: SvgProductKind,
  accent: string,
  gradId: string,
  metalId: string,
  limeId: string
) {
  switch (kind) {
    case 'headphones':
      return (
        <g>
          <path d="M58 106 C58 52, 182 52, 182 106" stroke={`url(#${metalId})`} strokeWidth="10" strokeLinecap="round" />
          <path d="M74 62 C98 46, 142 46, 166 62" stroke="#18201E" strokeWidth="14" strokeLinecap="round" />
          <rect x="46" y="96" width="28" height="52" rx="14" fill={`url(#${gradId})`} stroke={`url(#${metalId})`} strokeWidth="2.5" />
          <rect x="166" y="96" width="28" height="52" rx="14" fill={`url(#${gradId})`} stroke={`url(#${metalId})`} strokeWidth="2.5" />
          <ellipse cx="74" cy="122" rx="9" ry="22" fill="#18201E" />
          <ellipse cx="166" cy="122" rx="9" ry="22" fill="#18201E" />
          <circle cx="58" cy="118" r="3" fill={`url(#${limeId})`} />
        </g>
      );

    case 'earbuds':
      return (
        <g>
          <rect x="68" y="64" width="104" height="82" rx="28" fill={`url(#${gradId})`} />
          <path d="M68 96 H172" stroke="#0B1F1B" strokeWidth="2.5" />
          <rect x="86" y="46" width="24" height="44" rx="12" fill="#1F2826" stroke={`url(#${metalId})`} strokeWidth="2" />
          <rect x="130" y="46" width="24" height="44" rx="12" fill="#1F2826" stroke={`url(#${metalId})`} strokeWidth="2" />
          <circle cx="98" cy="58" r="5" fill={`url(#${metalId})`} />
          <circle cx="142" cy="58" r="5" fill={`url(#${metalId})`} />
          <circle cx="120" cy="114" r="3" fill={`url(#${limeId})`} />
        </g>
      );

    case 'smartphone':
      return (
        <g>
          <rect x="78" y="20" width="84" height="150" rx="16" fill="#18201E" stroke={`url(#${metalId})`} strokeWidth="3" />
          <rect x="84" y="26" width="72" height="138" rx="12" fill={`url(#${gradId})`} />
          <path d="M84 126 Q116 96 156 122 L156 164 L84 164 Z" fill="#C7FF45" fillOpacity="0.22" />
          <rect x="108" y="31" width="24" height="5" rx="2.5" fill="#0B1F1B" />
          <rect x="92" y="46" width="24" height="28" rx="6" fill="#0E1715" fillOpacity="0.85" />
          <circle cx="100" cy="55" r="4" fill={`url(#${metalId})`} />
          <circle cx="100" cy="66" r="4" fill={`url(#${metalId})`} />
        </g>
      );

    case 'laptop':
      return (
        <g>
          <rect x="44" y="34" width="152" height="98" rx="8" fill="#18201E" stroke={`url(#${metalId})`} strokeWidth="2.5" />
          <rect x="50" y="40" width="140" height="86" rx="4" fill={`url(#${gradId})`} />
          <path d="M50 105 Q110 72 190 98 L190 126 L50 126 Z" fill="#C7FF45" fillOpacity="0.24" />
          <path d="M26 132 H214 L204 146 H36 Z" fill={`url(#${metalId})`} />
          <rect x="98" y="135" width="44" height="4" rx="2" fill="#46544F" />
        </g>
      );

    case 'tablet':
      return (
        <g>
          <rect x="48" y="30" width="144" height="114" rx="12" fill="#1D2523" stroke={`url(#${metalId})`} strokeWidth="3" />
          <rect x="55" y="37" width="130" height="100" rx="7" fill={`url(#${gradId})`} />
          <circle cx="120" cy="87" r="24" stroke={`url(#${limeId})`} strokeWidth="2.5" strokeDasharray="6 4" />
          <path d="M168 136 L202 74" stroke={`url(#${metalId})`} strokeWidth="5" strokeLinecap="round" />
        </g>
      );

    case 'smartwatch':
    case 'watch_classic':
      return (
        <g>
          <rect x="98" y="18" width="44" height="154" rx="14" fill={accent} />
          <rect x="82" y="54" width="76" height="82" rx={kind === 'watch_classic' ? 38 : 22} fill={`url(#${metalId})`} />
          <rect x="88" y="60" width="64" height="70" rx={kind === 'watch_classic' ? 32 : 18} fill="#141C1A" />
          <circle cx="120" cy="95" r="22" stroke="#2D3C38" strokeWidth="2" />
          <path d="M120 95 L120 79 M120 95 L133 101" stroke={`url(#${limeId})`} strokeWidth="2.8" strokeLinecap="round" />
          <rect x="158" y="80" width="6" height="16" rx="2" fill={`url(#${metalId})`} />
        </g>
      );

    case 'speaker':
      return (
        <g>
          <rect x="78" y="30" width="84" height="130" rx="24" fill={`url(#${gradId})`} stroke={`url(#${metalId})`} strokeWidth="2.5" />
          <ellipse cx="120" cy="40" rx="34" ry="8" fill={`url(#${metalId})`} />
          <circle cx="120" cy="40" r="10" fill="#18201E" />
          <circle cx="120" cy="96" r="22" fill="#0B1F1B" fillOpacity="0.45" />
          <circle cx="120" cy="96" r="8" fill={`url(#${limeId})`} fillOpacity="0.7" />
        </g>
      );

    case 'camera':
      return (
        <g>
          <rect x="44" y="56" width="152" height="92" rx="12" fill="#1E2422" stroke={`url(#${metalId})`} strokeWidth="2.5" />
          <rect x="52" y="56" width="136" height="24" rx="4" fill={`url(#${metalId})`} />
          <circle cx="124" cy="106" r="34" fill="#0F1413" stroke={`url(#${metalId})`} strokeWidth="4" />
          <circle cx="124" cy="106" r="22" fill={`url(#${gradId})`} />
          <circle cx="118" cy="100" r="6" fill="#FFFFFF" fillOpacity="0.28" />
          <rect x="64" y="46" width="22" height="10" rx="2" fill="#232B28" />
        </g>
      );

    case 'jacket':
    case 'kurta':
    case 'tee':
      return (
        <g>
          <path
            d="M78 36 L102 28 Q120 40 138 28 L162 36 L192 76 L172 94 L156 76 L156 156 H84 V76 L68 94 L48 76 Z"
            fill={`url(#${gradId})`}
            stroke="#1C2724"
            strokeWidth="2"
          />
          {kind === 'jacket' && (
            <>
              <path d="M120 38 V156" stroke="#0B1F1B" strokeWidth="2.5" />
              <rect x="92" y="88" width="18" height="22" rx="3" fill="#032C25" fillOpacity="0.45" />
              <rect x="130" y="88" width="18" height="22" rx="3" fill="#032C25" fillOpacity="0.45" />
            </>
          )}
          {kind === 'kurta' && <path d="M120 38 V96" stroke={`url(#${limeId})`} strokeWidth="2.5" strokeLinecap="round" />}
        </g>
      );

    case 'sneakers':
    case 'loafers':
      return (
        <g>
          <path
            d="M42 126 C44 96, 76 74, 102 68 L126 92 C148 98, 178 100, 196 114 C202 122, 198 136, 188 138 H48 C40 138, 40 132, 42 126 Z"
            fill={accent === '#D8DDD7' ? '#F3F4F0' : `url(#${gradId})`}
            stroke="#1B2522"
            strokeWidth="2"
          />
          <rect x="40" y="132" width="158" height="13" rx="6" fill="#EAECE7" stroke="#CBD2CD" strokeWidth="1.5" />
          <path d="M102 82 L118 92 M110 88 L126 98" stroke={`url(#${limeId})`} strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'serum':
    case 'fragrance':
    case 'moisturizer':
    case 'sanitizer':
      return (
        <g>
          {kind === 'moisturizer' ? (
            <>
              <rect x="70" y="76" width="100" height="72" rx="16" fill="#EDEBE3" stroke="#C8C4B6" strokeWidth="2" />
              <rect x="74" y="60" width="92" height="20" rx="8" fill="#D5D0C3" />
            </>
          ) : (
            <>
              <rect x="82" y="66" width="76" height="90" rx="14" fill={kind === 'serum' ? '#8B4A16' : `url(#${gradId})`} fillOpacity="0.92" />
              <rect x="104" y="42" width="32" height="24" rx="4" fill={kind === 'fragrance' ? '#B9996B' : '#1E2422'} />
              <rect x="112" y="24" width="16" height="20" rx="8" fill="#18201E" />
              <rect x="94" y="88" width="52" height="42" rx="4" fill="#F5F7F3" fillOpacity="0.9" />
            </>
          )}
        </g>
      );

    case 'kettle':
    case 'espresso':
      return (
        <g>
          <path d="M84 62 L152 62 L166 146 H70 Z" fill={`url(#${gradId})`} />
          <rect x="86" y="48" width="64" height="16" rx="4" fill={`url(#${metalId})`} />
          <path d="M156 126 C182 118, 184 74, 198 66" stroke={`url(#${metalId})`} strokeWidth="7" strokeLinecap="round" />
          <path d="M78 72 C52 72, 50 116, 72 126" stroke="#7A5438" strokeWidth="10" strokeLinecap="round" />
          <rect x="66" y="146" width="104" height="10" rx="4" fill="#1D2623" />
        </g>
      );

    case 'lamp':
      return (
        <g>
          <path d="M74 74 L94 36 H146 L166 74 Z" fill={`url(#${gradId})`} />
          <ellipse cx="120" cy="76" rx="42" ry="8" fill="#FFE6A3" fillOpacity="0.65" />
          <rect x="116" y="74" width="8" height="72" fill={`url(#${metalId})`} />
          <ellipse cx="120" cy="148" rx="34" ry="8" fill={`url(#${gradId})`} />
        </g>
      );

    case 'bag':
    case 'backpack':
      return (
        <g>
          <path d="M90 56 C90 32, 150 32, 150 56" stroke="#1E2422" strokeWidth="6" strokeLinecap="round" />
          <rect x="66" y="54" width="108" height="102" rx="18" fill={`url(#${gradId})`} />
          <path d="M66 96 H174" stroke="#0B1F1B" strokeWidth="3" />
          <rect x="110" y="90" width="20" height="14" rx="4" fill={`url(#${limeId})`} />
        </g>
      );

    case 'sunglasses':
      return (
        <g>
          <rect x="42" y="68" width="68" height="50" rx="16" fill="#18201E" stroke={`url(#${metalId})`} strokeWidth="3" />
          <rect x="130" y="68" width="68" height="50" rx="16" fill="#18201E" stroke={`url(#${metalId})`} strokeWidth="3" />
          <path d="M110 82 H130" stroke={`url(#${metalId})`} strokeWidth="5" />
          <path d="M52 78 L80 108" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="6" strokeLinecap="round" />
          <path d="M140 78 L168 108" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="6" strokeLinecap="round" />
        </g>
      );

    case 'wallet':
    case 'powerbank':
    case 'charger':
      return (
        <g>
          <rect x="64" y="48" width="112" height="94" rx="14" fill={`url(#${gradId})`} stroke={`url(#${metalId})`} strokeWidth="2.5" />
          <rect x="78" y="66" width="84" height="22" rx="6" fill="#0B1F1B" fillOpacity="0.5" />
          <rect x="142" y="106" width="20" height="10" rx="3" fill={`url(#${limeId})`} />
        </g>
      );

    case 'dumbbell':
      return (
        <g>
          <rect x="76" y="88" width="88" height="14" rx="4" fill={`url(#${metalId})`} />
          <polygon points="52,58 78,58 84,95 78,132 52,132 46,95" fill={`url(#${gradId})`} />
          <polygon points="162,58 188,58 194,95 188,132 162,132 156,95" fill={`url(#${gradId})`} />
        </g>
      );

    case 'bottle':
      return (
        <g>
          <rect x="92" y="44" width="56" height="114" rx="16" fill={`url(#${gradId})`} />
          <rect x="102" y="24" width="36" height="22" rx="6" fill={`url(#${limeId})`} />
          <rect x="100" y="82" width="40" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.35" />
        </g>
      );

    case 'mat':
      return (
        <g>
          <rect x="44" y="72" width="152" height="46" rx="23" fill={`url(#${gradId})`} />
          <circle cx="174" cy="95" r="22" fill="#D4C4A4" stroke="#6E5739" strokeWidth="3" />
          <circle cx="174" cy="95" r="8" fill="#6E5739" />
        </g>
      );

    case 'controller':
      return (
        <g>
          <path
            d="M62 66 H178 C196 66, 206 114, 194 134 C184 148, 166 134, 152 114 H88 C74 134, 56 148, 46 134 C34 114, 44 66, 62 66 Z"
            fill={`url(#${gradId})`}
            stroke={`url(#${metalId})`}
            strokeWidth="2.5"
          />
          <circle cx="82" cy="92" r="10" fill="#0B1F1B" />
          <circle cx="156" cy="84" r="5" fill={`url(#${limeId})`} />
          <circle cx="168" cy="94" r="5" fill={`url(#${metalId})`} />
        </g>
      );

    case 'drone':
      return (
        <g>
          <path d="M52 54 L188 134 M188 54 L52 134" stroke={`url(#${metalId})`} strokeWidth="6" strokeLinecap="round" />
          <rect x="98" y="70" width="44" height="50" rx="12" fill={`url(#${gradId})`} />
          <circle cx="52" cy="54" r="18" stroke={`url(#${limeId})`} strokeWidth="2.5" strokeDasharray="8 4" />
          <circle cx="188" cy="54" r="18" stroke={`url(#${limeId})`} strokeWidth="2.5" strokeDasharray="8 4" />
          <circle cx="52" cy="134" r="18" stroke={`url(#${limeId})`} strokeWidth="2.5" strokeDasharray="8 4" />
          <circle cx="188" cy="134" r="18" stroke={`url(#${limeId})`} strokeWidth="2.5" strokeDasharray="8 4" />
        </g>
      );

    case 'boardgame':
    case 'honey':
    case 'coffee':
    default:
      return (
        <g>
          <rect x="70" y="42" width="100" height="106" rx="14" fill={`url(#${gradId})`} stroke={`url(#${metalId})`} strokeWidth="2" />
          <rect x="86" y="64" width="68" height="46" rx="6" fill="#F5F7F3" fillOpacity="0.92" />
          <circle cx="120" cy="87" r="12" fill={accent} />
        </g>
      );
  }
}
