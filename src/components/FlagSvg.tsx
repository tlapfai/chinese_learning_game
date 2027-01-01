interface FlagSvgProps {
  code: string;
  className?: string;
}

export function FlagSvg({ code, className = 'w-44 h-28 sm:w-52 sm:h-34' }: FlagSvgProps) {
  const renderPattern = () => {
    switch (code) {
      case 'CN':
        return (
          <>
            <rect width="120" height="80" fill="#de2910" />
            <polygon
              points="20,10 23,19 32,19 25,24 27,33 20,28 13,33 15,24 8,19 17,19"
              fill="#ffde00"
            />
            <circle cx="38" cy="10" r="2.8" fill="#ffde00" />
            <circle cx="44" cy="17" r="2.8" fill="#ffde00" />
            <circle cx="44" cy="26" r="2.8" fill="#ffde00" />
            <circle cx="38" cy="33" r="2.8" fill="#ffde00" />
          </>
        );
      case 'HK':
        return (
          <>
            <rect width="120" height="80" fill="#de2910" />
            <g transform="translate(60,40)">
              {[0, 72, 144, 216, 288].map((a) => (
                <g key={a} transform={`rotate(${a})`}>
                  <ellipse cx="0" cy="-14" rx="7" ry="13" fill="#ffffff" />
                  <circle cx="0" cy="-14" r="2" fill="#de2910" />
                </g>
              ))}
              <circle r="4" fill="#ffffff" />
            </g>
          </>
        );
      case 'JP':
        return (
          <>
            <rect width="120" height="80" fill="#ffffff" />
            <circle cx="60" cy="40" r="22" fill="#bc002d" />
          </>
        );
      case 'KR':
        return (
          <>
            <rect width="120" height="80" fill="#ffffff" />
            <path d="M60,22 A18,18 0 0,1 60,58 A9,9 0 0,1 60,40 A9,9 0 0,0 60,22 Z" fill="#cd2e3a" />
            <path d="M60,58 A18,18 0 0,1 60,22 A9,9 0 0,1 60,40 A9,9 0 0,0 60,58 Z" fill="#0047a0" />
            <g stroke="#0f172a" strokeWidth="3">
              <line x1="20" y1="22" x2="32" y2="12" />
              <line x1="24" y1="27" x2="36" y2="17" />
              <line x1="88" y1="12" x2="100" y2="22" />
              <line x1="84" y1="17" x2="96" y2="27" />
              <line x1="20" y1="58" x2="32" y2="68" />
              <line x1="24" y1="53" x2="36" y2="63" />
              <line x1="88" y1="68" x2="100" y2="58" />
              <line x1="84" y1="63" x2="96" y2="53" />
            </g>
          </>
        );
      case 'SG':
        return (
          <>
            <rect width="120" height="40.4" fill="#ef3340" />
            <rect y="40" width="120" height="40" fill="#ffffff" />
            <circle cx="28" cy="20" r="12" fill="#ffffff" />
            <circle cx="33" cy="20" r="10.5" fill="#ef3340" />
            <circle cx="38" cy="14" r="2.2" fill="#ffffff" />
            <circle cx="44" cy="18" r="2.2" fill="#ffffff" />
            <circle cx="42" cy="25" r="2.2" fill="#ffffff" />
            <circle cx="34" cy="25" r="2.2" fill="#ffffff" />
            <circle cx="32" cy="18" r="2.2" fill="#ffffff" />
          </>
        );
      case 'TH':
        return (
          <>
            <rect width="120" height="13.5" fill="#a51931" />
            <rect y="13.5" width="120" height="13.5" fill="#f8fafc" />
            <rect y="27" width="120" height="26" fill="#2d2a4a" />
            <rect y="53" width="120" height="13.5" fill="#f8fafc" />
            <rect y="66.5" width="120" height="13.5" fill="#a51931" />
          </>
        );
      case 'GB':
        return (
          <>
            <rect width="120" height="80" fill="#012169" />
            <line x1="0" y1="0" x2="120" y2="80" stroke="#ffffff" strokeWidth="14" />
            <line x1="120" y1="0" x2="0" y2="80" stroke="#ffffff" strokeWidth="14" />
            <line x1="0" y1="0" x2="120" y2="80" stroke="#c8102e" strokeWidth="6" />
            <line x1="120" y1="0" x2="0" y2="80" stroke="#c8102e" strokeWidth="6" />
            <rect x="48" width="24" height="80" fill="#ffffff" />
            <rect y="28" width="120" height="24" fill="#ffffff" />
            <rect x="53" width="14" height="80" fill="#c8102e" />
            <rect y="33" width="120" height="14" fill="#c8102e" />
          </>
        );
      case 'FR':
        return (
          <>
            <rect x="0" width="40.4" height="80" fill="#002395" />
            <rect x="40" width="40.4" height="80" fill="#ffffff" />
            <rect x="80" width="40" height="80" fill="#ed2939" />
          </>
        );
      case 'DE':
        return (
          <>
            <rect y="0" width="120" height="27" fill="#0f172a" />
            <rect y="26.7" width="120" height="27" fill="#dd0000" />
            <rect y="53.3" width="120" height="27" fill="#ffce00" />
          </>
        );
      case 'IT':
        return (
          <>
            <rect x="0" width="40.4" height="80" fill="#009246" />
            <rect x="40" width="40.4" height="80" fill="#ffffff" />
            <rect x="80" width="40" height="80" fill="#ce2b37" />
          </>
        );
      case 'CH':
        return (
          <>
            <rect width="120" height="80" fill="#d52b1e" />
            <rect x="51" y="16" width="18" height="48" fill="#ffffff" />
            <rect x="36" y="31" width="48" height="18" fill="#ffffff" />
          </>
        );
      case 'SE':
        return (
          <>
            <rect width="120" height="80" fill="#006aa7" />
            <rect x="34" width="14" height="80" fill="#fecc00" />
            <rect y="33" width="120" height="14" fill="#fecc00" />
          </>
        );
      case 'ES':
        return (
          <>
            <rect y="0" width="120" height="20" fill="#aa151b" />
            <rect y="20" width="120" height="40" fill="#f1bf00" />
            <rect y="60" width="120" height="20" fill="#aa151b" />
            <rect x="26" y="31" width="12" height="18" rx="3" fill="#aa151b" stroke="#78350f" strokeWidth="1.5" />
          </>
        );
      case 'NL':
        return (
          <>
            <rect y="0" width="120" height="27" fill="#ae1c28" />
            <rect y="26.7" width="120" height="27" fill="#ffffff" />
            <rect y="53.3" width="120" height="27" fill="#21468b" />
          </>
        );
      case 'US':
        return (
          <>
            {Array.from({ length: 13 }, (_, i) => (
              <rect
                key={i}
                y={Number(((i * 80) / 13).toFixed(1))}
                width="120"
                height={Number((80 / 13 + 0.4).toFixed(1))}
                fill={i % 2 === 0 ? '#b22234' : '#ffffff'}
              />
            ))}
            <rect width="52" height="43" fill="#3c3b6e" />
            {Array.from({ length: 20 }, (_, i) => (
              <circle
                key={i}
                cx={8 + (i % 5) * 9}
                cy={7 + Math.floor(i / 5) * 9}
                r="1.8"
                fill="#ffffff"
              />
            ))}
          </>
        );
      case 'CA':
        return (
          <>
            <rect width="30" height="80" fill="#ff0000" />
            <rect x="30" width="60" height="80" fill="#ffffff" />
            <rect x="90" width="30" height="80" fill="#ff0000" />
            <polygon
              points="60,16 65,30 76,26 70,38 78,44 65,48 63,56 60,55 60,66 58,66 58,55 55,56 53,48 42,44 50,38 44,26 55,30"
              fill="#ff0000"
            />
          </>
        );
      case 'AU':
        return (
          <>
            <rect width="120" height="80" fill="#00008b" />
            <rect width="54" height="36" fill="#012169" />
            <line x1="0" y1="0" x2="54" y2="36" stroke="#ffffff" strokeWidth="6" />
            <line x1="54" y1="0" x2="0" y2="36" stroke="#ffffff" strokeWidth="6" />
            <rect x="22" width="10" height="36" fill="#ffffff" />
            <rect y="13" width="54" height="10" fill="#ffffff" />
            <rect x="24.5" width="5" height="36" fill="#c8102e" />
            <rect y="15.5" width="54" height="5" fill="#c8102e" />
            <circle cx="27" cy="58" r="6" fill="#ffffff" />
            <circle cx="90" cy="18" r="4" fill="#ffffff" />
            <circle cx="102" cy="36" r="4" fill="#ffffff" />
            <circle cx="80" cy="40" r="4" fill="#ffffff" />
            <circle cx="92" cy="60" r="4.5" fill="#ffffff" />
          </>
        );
      case 'BR':
        return (
          <>
            <rect width="120" height="80" fill="#009c3b" />
            <polygon points="60,10 106,40 60,70 14,40" fill="#ffdf00" />
            <circle cx="60" cy="40" r="16" fill="#002776" />
            <path d="M44,37 Q60,32 76,43" stroke="#ffffff" strokeWidth="3.5" fill="none" />
          </>
        );
      case 'IE':
        return (
          <>
            <rect x="0" width="40.4" height="80" fill="#169b62" />
            <rect x="40" width="40.4" height="80" fill="#ffffff" />
            <rect x="80" width="40" height="80" fill="#ff883e" />
          </>
        );
      case 'BE':
        return (
          <>
            <rect x="0" width="40.4" height="80" fill="#0f172a" />
            <rect x="40" width="40.4" height="80" fill="#fae042" />
            <rect x="80" width="40" height="80" fill="#ed2939" />
          </>
        );
      case 'PT':
        return (
          <>
            <rect x="0" width="48" height="80" fill="#006600" />
            <rect x="48" width="72" height="80" fill="#ff0000" />
            <circle cx="48" cy="40" r="14" fill="#ffde00" stroke="#92400e" strokeWidth="2" />
            <rect x="42" y="34" width="12" height="12" rx="2" fill="#dc2626" />
          </>
        );
      case 'GR':
        return (
          <>
            {Array.from({ length: 9 }, (_, i) => (
              <rect
                key={i}
                y={Number(((i * 80) / 9).toFixed(1))}
                width="120"
                height={Number((80 / 9 + 0.4).toFixed(1))}
                fill={i % 2 === 0 ? '#0d5eaf' : '#ffffff'}
              />
            ))}
            <rect width="44" height="44.4" fill="#0d5eaf" />
            <rect x="17.5" width="9" height="44.4" fill="#ffffff" />
            <rect y="17.5" width="44" height="9" fill="#ffffff" />
          </>
        );
      case 'AT':
        return (
          <>
            <rect y="0" width="120" height="27" fill="#ed2939" />
            <rect y="26.7" width="120" height="27" fill="#ffffff" />
            <rect y="53.3" width="120" height="27" fill="#ed2939" />
          </>
        );
      case 'CZ':
        return (
          <>
            <rect y="0" width="120" height="40.4" fill="#ffffff" />
            <rect y="40" width="120" height="40" fill="#d7141a" />
            <polygon points="0,0 58,40 0,80" fill="#11457e" />
          </>
        );
      case 'PL':
        return (
          <>
            <rect y="0" width="120" height="40.4" fill="#ffffff" />
            <rect y="40" width="120" height="40" fill="#dc143c" />
          </>
        );
      case 'DK':
        return (
          <>
            <rect width="120" height="80" fill="#c60c30" />
            <rect x="34" width="12" height="80" fill="#ffffff" />
            <rect y="34" width="120" height="12" fill="#ffffff" />
          </>
        );
      case 'NO':
        return (
          <>
            <rect width="120" height="80" fill="#ba0c2f" />
            <rect x="31" width="18" height="80" fill="#ffffff" />
            <rect y="31" width="120" height="18" fill="#ffffff" />
            <rect x="35" width="10" height="80" fill="#00205b" />
            <rect y="35" width="120" height="10" fill="#00205b" />
          </>
        );
      case 'FI':
        return (
          <>
            <rect width="120" height="80" fill="#ffffff" />
            <rect x="33" width="16" height="80" fill="#003580" />
            <rect y="32" width="120" height="16" fill="#003580" />
          </>
        );
      case 'UA':
        return (
          <>
            <rect y="0" width="120" height="40.4" fill="#005bbb" />
            <rect y="40" width="120" height="40" fill="#ffd500" />
          </>
        );
      case 'RO':
        return (
          <>
            <rect x="0" width="40.4" height="80" fill="#002b7f" />
            <rect x="40" width="40.4" height="80" fill="#fcd116" />
            <rect x="80" width="40" height="80" fill="#ce1126" />
          </>
        );
      default:
        return <rect width="120" height="80" fill="#e2e8f0" />;
    }
  };

  return (
    <svg
      viewBox="0 0 120 80"
      role="img"
      aria-label="世界國旗"
      className={`${className} mx-auto rounded-2xl border-4 border-slate-300 shadow-md bg-white`}
    >
      {renderPattern()}
    </svg>
  );
}
