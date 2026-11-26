import React from 'react';
import { LEX_SKINS, type LexSkin } from '../data/themesAndTomes';

export type LexMood = 'idle' | 'excited' | 'danger' | 'gameover';

interface LexMascotProps {
  skinId: string;
  mood: LexMood;
  size?: number;
}

export const LexMascot: React.FC<LexMascotProps> = ({ skinId, mood, size = 108 }) => {
  const skin: LexSkin = LEX_SKINS.find((s) => s.id === skinId) ?? LEX_SKINS[0];
  const gradId = `lexGrad_${skin.id}_${mood}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      className={`lex-svg lex-mood-${mood}`}
      role="img"
      aria-label={`${skin.name} mascot`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={skin.bodyStart} />
          <stop offset="100%" stopColor={skin.bodyEnd} />
        </linearGradient>
      </defs>

      {/* Open mini book podium under Lex */}
      <path
        d="M22 134 L80 146 L138 134 L138 150 L80 158 L22 150 Z"
        fill="#7f1d1d"
        stroke="#3b0a0a"
        strokeWidth="2.5"
      />
      <path
        d="M28 130 L80 141 L132 130 L124 118 L80 127 L36 118 Z"
        fill="#fdf6e3"
        stroke="#b08968"
        strokeWidth="2"
      />

      {/* Dragon wings/tail accent if dragon skin */}
      {skin.accessory === 'dragon' && (
        <path
          d="M44 96 L18 76 L30 98 L16 108 L46 110 Z"
          fill="#dc2626"
          stroke="#7f1d1d"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {/* Worm body segments */}
      <circle
        cx="56"
        cy="118"
        r="19"
        fill={`url(#${gradId})`}
        stroke={skin.strokeColor}
        strokeWidth="3"
      />
      <circle
        cx="69"
        cy="96"
        r="21"
        fill={`url(#${gradId})`}
        stroke={skin.strokeColor}
        strokeWidth="3"
      />
      {/* Head */}
      <circle
        cx="84"
        cy="66"
        r="28"
        fill={`url(#${gradId})`}
        stroke={skin.strokeColor}
        strokeWidth="3.2"
      />

      {/* Belly highlight */}
      <ellipse cx="64" cy="103" rx="8" ry="5" fill="#ffffff" opacity="0.22" />

      {/* Royal bow tie */}
      {skin.accessory === 'crown' && (
        <g>
          <polygon points="78,94 65,87 65,101" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.8" />
          <polygon points="78,94 91,87 91,101" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.8" />
          <circle cx="78" cy="94" r="3.5" fill="#fbbf24" />
        </g>
      )}

      {/* Eyes */}
      <circle cx="74" cy="62" r="8.5" fill="#ffffff" stroke="#3f2817" strokeWidth="2.4" />
      <circle cx="96" cy="62" r="8.5" fill="#ffffff" stroke="#3f2817" strokeWidth="2.4" />

      {mood === 'gameover' ? (
        <g stroke="#1f2937" strokeWidth="2.4" strokeLinecap="round">
          <line x1="71" y1="59" x2="77" y2="65" />
          <line x1="77" y1="59" x2="71" y2="65" />
          <line x1="93" y1="59" x2="99" y2="65" />
          <line x1="99" y1="59" x2="93" y2="65" />
        </g>
      ) : (
        <g>
          <circle
            cx={mood === 'danger' ? 74 : 76}
            cy={mood === 'excited' ? 60 : 62}
            r={mood === 'danger' ? 3.2 : 4}
            fill="#1c1917"
          />
          <circle
            cx={mood === 'danger' ? 96 : 98}
            cy={mood === 'excited' ? 60 : 62}
            r={mood === 'danger' ? 3.2 : 4}
            fill="#1c1917"
          />
          <circle cx="77.5" cy="60" r="1.4" fill="#ffffff" />
          <circle cx="99.5" cy="60" r="1.4" fill="#ffffff" />
        </g>
      )}

      {/* Glasses / Monocle */}
      {skin.accessory === 'glasses' && (
        <g stroke="#78350f" strokeWidth="2.4" fill="none">
          <circle cx="74" cy="62" r="10.2" />
          <circle cx="96" cy="62" r="10.2" />
          <line x1="84" y1="62" x2="86" y2="62" />
        </g>
      )}
      {(skin.accessory === 'wizard' || skin.accessory === 'detective') && (
        <g>
          <circle cx="96" cy="62" r="10.8" fill="none" stroke="#eab308" strokeWidth="2.5" />
          <line x1="106" y1="66" x2="108" y2="82" stroke="#eab308" strokeWidth="1.6" />
        </g>
      )}

      {/* Mouth expression */}
      {mood === 'excited' && (
        <path
          d="M72 75 Q85 90 98 75 Z"
          fill="#7f1d1d"
          stroke="#1f2937"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {mood === 'idle' && (
        <path
          d="M73 76 Q85 86 96 75"
          fill="none"
          stroke="#14532d"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {mood === 'danger' && (
        <ellipse cx="85" cy="79" rx="6.5" ry="5" fill="#7f1d1d" stroke="#1f2937" strokeWidth="2" />
      )}
      {mood === 'gameover' && (
        <path
          d="M73 82 Q85 73 96 82"
          fill="none"
          stroke="#1f2937"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}

      {/* Danger sweat drop */}
      {mood === 'danger' && (
        <path
          d="M115 52 C115 52 121 60 121 64 A6 6 0 1 1 109 64 C109 60 115 52 115 52 Z"
          fill="#38bdf8"
          stroke="#0284c7"
          strokeWidth="1.5"
        />
      )}

      {/* Hats & Headgear */}
      {skin.accessory === 'wizard' && (
        <g>
          <ellipse cx="84" cy="40" rx="34" ry="7" fill="#312e81" stroke="#1e1b4b" strokeWidth="2.5" />
          <path
            d="M58 40 L82 6 L98 16 L90 22 L108 40 Z"
            fill="#4338ca"
            stroke="#1e1b4b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <polygon points="82,22 84,27 89,27 85,30 86,35 82,32 78,35 79,30 75,27 80,27" fill="#fde047" />
        </g>
      )}
      {skin.accessory === 'crown' && (
        <g>
          <path
            d="M62 42 L60 22 L73 31 L84 18 L95 31 L108 22 L106 42 Z"
            fill="#fbbf24"
            stroke="#92400e"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="84" cy="33" r="3.2" fill="#dc2626" />
          <circle cx="70" cy="35" r="2.5" fill="#2563eb" />
          <circle cx="98" cy="35" r="2.5" fill="#16a34a" />
        </g>
      )}
      {skin.accessory === 'detective' && (
        <g>
          <path
            d="M54 44 Q84 16 114 44 Z"
            fill="#92400e"
            stroke="#451a03"
            strokeWidth="2.4"
          />
          <path d="M50 44 Q84 38 122 45" fill="none" stroke="#451a03" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="84" cy="24" rx="8" ry="3.5" fill="#78350f" />
        </g>
      )}
      {skin.accessory === 'dragon' && (
        <g>
          <path d="M68 41 L58 20 L76 35 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.2" />
          <path d="M98 41 L110 20 L90 35 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
};
