export function DmyGarageLogo({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const dim = size === 'lg' ? 'w-10 h-10' : size === 'md' ? 'w-7 h-7' : 'w-5 h-5';
  return (
    <svg
      viewBox="0 0 48 48"
      className={`${dim} shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dmy-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="dmy-dark" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      {/* Hexagonal Shield Background */}
      <polygon points="24,2 44,12 44,36 24,46 4,36 4,12" fill="url(#dmy-dark)" stroke="url(#dmy-gold)" strokeWidth="2.5" />
      {/* Wrench Silhouette */}
      <path
        d="M31.5 13.5 L34.5 16.5 L22 29 L16 31 L18 25 Z"
        fill="url(#dmy-gold)"
      />
      <circle cx="33" cy="15" r="3.5" fill="none" stroke="url(#dmy-gold)" strokeWidth="2.5" />
      {/* Gear teeth hints */}
      <path d="M15 15 L19 19 M33 29 L29 25" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
      {/* Center DMY Letters */}
      <text
        x="24"
        y="27"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="900"
        fontFamily="sans-serif"
        letterSpacing="-0.5"
      >
        DMY
      </text>
    </svg>
  );
}
