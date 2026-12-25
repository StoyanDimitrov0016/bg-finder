import { useId } from "react";

interface LogoMarkProps {
  className?: string;
}

const PIN =
  "M12 1.5C7.4 1.5 3.7 5.1 3.7 9.7c0 5.6 6.9 11.8 7.7 12.5.35.3.85.3 1.2 0 .8-.7 7.7-6.9 7.7-12.5C20.3 5.1 16.6 1.5 12 1.5z";

/**
 * The BG Finder mark, the same as the favicon (`public/favicon.svg`): a slate map pin with a
 * light edge, the flag's three stripes in its round head. On either theme
 * the light edge parts the pin from the map behind it.
 */
export function LogoMark({ className }: LogoMarkProps) {
  const flag = useId();

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <clipPath id={flag}>
        <circle cx="32" cy="27.2" r="13.5" />
      </clipPath>
      <path
        d={PIN}
        transform="translate(0.8 2) scale(2.6)"
        fill="#334155"
        stroke="#f1f5f9"
        strokeWidth="1.15"
      />
      <g clipPath={`url(#${flag})`}>
        <rect x="18" y="13.7" width="28" height="9" fill="#f8fafc" />
        <rect x="18" y="22.7" width="28" height="9" fill="#00966e" />
        <rect x="18" y="31.7" width="28" height="9.1" fill="#d62612" />
      </g>
      <circle cx="32" cy="27.2" r="13.5" fill="none" stroke="#0b1220" strokeWidth="2" />
    </svg>
  );
}
