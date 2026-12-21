import { useId } from "react";
import type { Plate } from "~/data/plates";

/** Plate letters are chosen to look the same in both scripts; the plate font is Latin-only. */
const LOOKS_LIKE: Record<string, string> = {
  А: "A",
  В: "B",
  Е: "E",
  К: "K",
  М: "M",
  Н: "H",
  О: "O",
  Р: "P",
  С: "C",
  Т: "T",
  У: "Y",
  Х: "X",
};

function glyphs(text: string) {
  return [...text].map((ch) => LOOKS_LIKE[ch] ?? ch);
}

/** The drawing, in plate millimetres: a 520 × 110 plate inside a few millimetres of rim. */
export const PLATE_VIEW = { width: 540, height: 130 };

const PLATE = { x: 10, y: 10, width: 520, height: 110 };
/** The white face inside the black border. */
const FACE = { x: 14, y: 14, width: 512, height: 102 };
const BAND_WIDTH = 50;
const BAND_CENTER = FACE.x + BAND_WIDTH / 2;
/** Every character sits in a slot of the same width; a gap separates code, digits and series. */
const SLOT = 51;
const GAP = 17;
/** The plate font is narrower than the real DIN lettering; widen each character to match. */
const WIDEN = 1.12;
const TEXT_LEFT = FACE.x + BAND_WIDTH + 6;
const TEXT_RIGHT = FACE.x + FACE.width - 6;
const BASELINE = 101;

/** A five-pointed star of outer radius `r`, centred on (cx, cy). */
function starPath(cx: number, cy: number, r: number) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.4;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + Math.cos(angle) * radius).toFixed(2)} ${(cy + Math.sin(angle) * radius).toFixed(2)}`;
  });

  return `M${points.join("L")}Z`;
}

const STARS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  return starPath(BAND_CENTER + Math.cos(angle) * 16, 46 + Math.sin(angle) * 16, 3.6);
});

interface Character {
  x: number;
  text: string;
  hidden: boolean;
}

/**
 * Places code, digits and series slot by slot. The code always takes two slots, and a one-letter
 * code (E, X…) sits centred across both, as on real plates, so every plate lines up the same.
 */
function layout(groups: Array<{ chars: string[]; slots: number; hidden: boolean }>): Character[] {
  const count = groups.reduce((sum, group) => sum + group.slots, 0);
  const width = count * SLOT + (groups.length - 1) * GAP;
  let x = (TEXT_LEFT + TEXT_RIGHT) / 2 - width / 2;
  const characters: Character[] = [];
  for (const group of groups) {
    const inset = ((group.slots - group.chars.length) * SLOT) / 2;
    for (const [i, text] of group.chars.entries()) {
      characters.push({ x: x + inset + SLOT * i + SLOT / 2, text, hidden: group.hidden });
    }
    x += group.slots * SLOT + GAP;
  }

  return characters;
}

interface LicensePlateProps {
  plate: Plate;
  /** Hide the province code, to ask for it. */
  hideCode: boolean;
  className?: string;
  /** Where to draw it inside another SVG, in that SVG's units. */
  frame?: { x: number; y: number; width: number; height: number };
}

/** A Bulgarian car plate in the EU format: 520 × 110 mm, DIN-style characters, the blue band. */
export function LicensePlate({ plate, hideCode, className, frame }: LicensePlateProps) {
  const id = useId();
  // Always two marks, so the hidden code's length gives nothing away.
  const code = hideCode ? ["?", "?"] : glyphs(plate.code);
  const label = `${hideCode ? "?" : plate.code} ${plate.digits} ${plate.series}`;
  const characters = layout([
    { chars: code, slots: 2, hidden: hideCode },
    { chars: [...plate.digits], slots: 4, hidden: false },
    { chars: glyphs(plate.series), slots: 2, hidden: false },
  ]);

  return (
    <svg
      viewBox={`0 0 ${PLATE_VIEW.width} ${PLATE_VIEW.height}`}
      className={className}
      role="img"
      aria-label={label}
      {...frame}
    >
      <defs>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e5e7eb" />
          <stop offset="0.5" stopColor="#b8bdc3" />
          <stop offset="1" stopColor="#d4d7db" />
        </linearGradient>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfbfa" />
          <stop offset="1" stopColor="#e9ebea" />
        </linearGradient>
        <clipPath id={`${id}-face-clip`}>
          <rect {...FACE} rx="6" />
        </clipPath>
      </defs>

      {/* Rim and black border. */}
      <rect x="2" y="2" width="536" height="126" rx="15" fill={`url(#${id}-rim)`} />
      <rect {...PLATE} rx="9" fill="#16181b" />

      {/* Face and the blue EU band, clipped to the face's rounded corners. */}
      <g clipPath={`url(#${id}-face-clip)`}>
        <rect {...FACE} fill={`url(#${id}-face)`} />
        <rect x={FACE.x} y={FACE.y} width={BAND_WIDTH} height={FACE.height} fill="#1f4e9e" />
      </g>
      {STARS.map((d) => (
        <path key={d} d={d} fill="#facc15" />
      ))}
      <text
        transform={`translate(${BAND_CENTER} 107) scale(1.3 1)`}
        fill="#fff"
        fontSize="33"
        fontWeight="700"
        textAnchor="middle"
        className="font-plate"
      >
        BG
      </text>

      {characters.map((character) => (
        <text
          key={character.x}
          transform={`translate(${character.x} ${BASELINE}) scale(${WIDEN} 1)`}
          fill={character.hidden ? "#d97706" : "#111316"}
          fontSize="100"
          fontWeight="600"
          textAnchor="middle"
          className="font-plate"
        >
          {character.text}
        </text>
      ))}
    </svg>
  );
}
