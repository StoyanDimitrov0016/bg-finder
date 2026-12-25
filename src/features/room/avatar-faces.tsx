import type { ReactNode } from "react";
import type { Avatar } from "~/room/avatars";

/*
 * The avatars' drawings, 48 by 48: one big head each, in flat colours on a light disc, so an
 * animal is still itself at the size of a line of text. Our own rather than emoji, which every
 * system draws in its own way.
 */

const INK = "#1f2433";

function eyes(left: number, y: number, r = 2.4) {
  return (
    <>
      <circle cx={left} cy={y} r={r} fill={INK} />
      <circle cx={48 - left} cy={y} r={r} fill={INK} />
    </>
  );
}

/** The same shape on both sides of the middle. */
function pair(shape: ReactNode) {
  return (
    <>
      {shape}
      <g transform="matrix(-1 0 0 1 48 0)">{shape}</g>
    </>
  );
}

function line(d: string, stroke = INK, width = 1.8) {
  return (
    <path
      d={d}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

interface Look {
  /** The disc behind the head. */
  ground: string;
  face: ReactNode;
}

export const LOOKS: Record<Avatar, Look> = {
  bear: {
    ground: "#ffd58a",
    face: (
      <>
        {pair(<circle cx="11.5" cy="14" r="6.5" fill="#7a4526" />)}
        {pair(<circle cx="11.5" cy="14" r="3.2" fill="#c98f5e" />)}
        <circle cx="24" cy="27" r="16" fill="#7a4526" />
        <ellipse cx="24" cy="33" rx="8" ry="6.5" fill="#efcda4" />
        <ellipse cx="24" cy="30" rx="3.4" ry="2.4" fill={INK} />
        {line("M24 32v3M20.5 35.5q3.5 2.5 7 0")}
        {eyes(16.5, 24)}
      </>
    ),
  },
  wolf: {
    ground: "#b8d4f5",
    face: (
      <>
        <path fill="#5b6b82" d="M7 4l12 9h10l12-9 1 23-9 11-9 6-9-6-9-11z" />
        {pair(<path fill="#2f3a4d" d="M10.5 10l5.5 5-5 5z" />)}
        <path fill="#f1f5fa" d="M6 27l10 0 8 6 8-6 10 0-9 11-9 6-9-6z" />
        <ellipse cx="24" cy="37.5" rx="3.6" ry="2.6" fill={INK} />
        {eyes(16.5, 23.5)}
        {line("M12.5 18.5l6 2.5M35.5 18.5l-6 2.5", "#2f3a4d", 2)}
      </>
    ),
  },
  fox: {
    ground: "#b5ead0",
    face: (
      <>
        <path fill="#f0751a" d="M5 6l13 7h12l13-7v18c0 8-10 15-19 19C15 39 5 32 5 24z" />
        {pair(<path fill="#40241a" d="M5 6l7.5 4L5.5 18z" />)}
        <path
          fill="#fff6ea"
          d="M5 24c6-1 13 2 19 11 6-9 13-12 19-11 0 8-10 15-19 19C15 39 5 32 5 24z"
        />
        <circle cx="24" cy="38.5" r="3" fill={INK} />
        {eyes(16, 23)}
      </>
    ),
  },
  eagle: {
    ground: "#8ecbff",
    face: (
      <>
        <path fill="#6b3f22" d="M3 48c1-11 9-15 21-15s20 4 21 15z" />
        <path
          fill="#fff"
          d="M24 6c10 0 16 7 16 16 0 6-1 11-3 16l-5-3-3 5-5-4-5 4-3-5-5 3c-2-5-3-10-3-16C8 13 14 6 24 6z"
        />
        <path fill="#ffb21c" d="M17 23c4-3 10-3 14 0 0 7-3 11-7 15-4-4-7-8-7-15z" />
        {line("M18 28.5q6 2.5 12 0", "#b86f00")}
        {eyes(15, 20.5, 2.6)}
        {line("M10.5 15l8 3.5M37.5 15l-8 3.5", "#6b3f22", 2.6)}
      </>
    ),
  },
  owl: {
    ground: "#d5c2ff",
    face: (
      <>
        <path fill="#6d4a86" d="M8 5l10 5h12l10-5 1 22c0 11-7 17-17 17S7 38 7 27z" />
        <path fill="#a884bf" d="M14 36c3-4 17-4 20 0-2 5-6 8-10 8s-8-3-10-8z" />
        {pair(<circle cx="15.5" cy="22" r="8.5" fill="#fff3d6" />)}
        {eyes(16.5, 22, 4.6)}
        {pair(<circle cx="18" cy="20.3" r="1.5" fill="#fff" />)}
        <path fill="#ffab1a" d="M24 25l3.5 4L24 34l-3.5-5z" />
      </>
    ),
  },
  hedgehog: {
    ground: "#d3ec94",
    face: (
      <>
        <path
          fill="#5a3b28"
          d="M24.0 3.0L26.9 9.3L31.9 4.5L32.4 11.4L38.8 8.7L36.8 15.4L43.7 15.2L39.4 20.6L45.9 23.0L39.9 26.5L45.2 31.0L38.3 32.1L41.6 38.3L34.8 36.8L35.6 43.7L29.8 39.9L28.0 46.6L24.0 41.0L20.0 46.6L18.2 39.9L12.4 43.7L13.2 36.8L6.4 38.3L9.7 32.1L2.8 31.0L8.1 26.5L2.1 23.0L8.6 20.6L4.3 15.2L11.2 15.4L9.2 8.7L15.6 11.4L16.1 4.5L21.1 9.3z"
        />
        <path fill="#f6d9b2" d="M24 19c3-4 12-2 12 7 0 9-6 15-12 15s-12-6-12-15c0-9 9-11 12-7z" />
        <circle cx="24" cy="32.5" r="3.3" fill={INK} />
        {line("M20.5 37q3.5 2 7 0")}
        {eyes(17.5, 27)}
      </>
    ),
  },
  deer: {
    ground: "#a9e2b0",
    face: (
      <>
        {pair(line("M18 17C10 14 9 9 10 3M10.5 10L4.5 7M13 14l2-8", "#6d4526", 2.8))}
        {pair(<path fill="#a9632f" d="M16 20C10 16 5 17 3 20c3 5 8 6 13 5z" />)}
        <path
          fill="#c27a3e"
          d="M24 14c7 0 10 4 10 10 0 9-4 20-10 20s-10-11-10-20c0-6 3-10 10-10z"
        />
        <path
          fill="#f8e3c5"
          d="M24 31c5 0 7 3 6.5 6-1 5-3.5 7-6.5 7s-5.5-2-6.5-7c-.5-3 1.5-6 6.5-6z"
        />
        <ellipse cx="24" cy="35.5" rx="3.8" ry="2.7" fill={INK} />
        {eyes(18, 25.5)}
      </>
    ),
  },
  boar: {
    ground: "#ffc1ad",
    face: (
      <>
        {pair(<path fill="#3d2f2d" d="M6 7l13 5-8 11z" />)}
        <path fill="#5f4a46" d="M24 9c11 0 17 7 17 17 0 11-7 17-17 17S7 37 7 26C7 16 13 9 24 9z" />
        <path fill="#3d2f2d" d="M18 9.5L20 4l4 3.5L28 4l2 5.5-6 7z" />
        {pair(<path fill="#fff" d="M11 27c-1 5 1 9 6 10l1-5c-3 0-5-2-7-5z" />)}
        <ellipse cx="24" cy="32" rx="9" ry="7" fill="#e79a90" />
        {pair(<ellipse cx="20.7" cy="32" rx="1.7" ry="2.6" fill="#6b2f2f" />)}
        {pair(<circle cx="16" cy="21.5" r="3.4" fill="#fff" />)}
        {eyes(16.4, 21.8, 2)}
      </>
    ),
  },
  turtle: {
    ground: "#a5ebe0",
    face: (
      <>
        <circle cx="24" cy="21" r="17.5" fill="#23693f" />
        <path fill="#4aa05c" d="M24 6l7 5-2.5 8h-9L17 11z" />
        {pair(<path fill="#4aa05c" d="M14.5 12.5l2.5 8-6 5-3-5c0-3 2.5-6 6.5-8z" />)}
        <path fill="#a6dc62" d="M24 18c8 0 13 5 13 12.5S31 44 24 44s-13-6-13-13.5S16 18 24 18z" />
        {eyes(17.5, 29, 2.7)}
        {line("M18 36q6 4.5 12 0")}
      </>
    ),
  },
  dolphin: {
    ground: "#a3e6ff",
    face: (
      <>
        <path fill="#1f5c9e" d="M17 15c0-5 2-9 7-11 0 4 1 7 5 10z" />
        <path
          fill="#2f7fcf"
          d="M3 37c2-15 12-25 24-25 7 0 11 4 12 9 3 0 6 1 7 3 0 3-4 5-9 5-6 1-10 3-14 7 1 3 1 6-1 9-3-1-5-3-6-6-5 0-9 0-13-2z"
        />
        <path
          fill="#eaf7ff"
          d="M8 38c6-1 10-7 17-10 5-2 13-1 21-4 0 3-4 5-9 5-6 1-10 3-14 7-3 2-9 3-15 2z"
        />
        <circle cx="32" cy="20.5" r="2.5" fill={INK} />
      </>
    ),
  },
  duck: {
    ground: "#ffe08a",
    face: (
      <>
        <path fill="#8a5a3a" d="M6 48c1-7 8-10 18-10s17 3 18 10z" />
        <path fill="#fff" d="M12 34h24l1 5q-13 4-26 0z" />
        <circle cx="24" cy="21" r="15.5" fill="#14804f" />
        <path
          fill="#ff9c1a"
          d="M24 22c5 0 6 3 10 5 3 2 1 7-3 7-3 0-4-1-7-1s-4 1-7 1c-4 0-6-5-3-7 4-2 5-5 10-5z"
        />
        {pair(<circle cx="21.7" cy="26" r=".9" fill="#a85a00" />)}
        {pair(<circle cx="16" cy="17.5" r="3.7" fill="#fff" />)}
        {eyes(16.6, 17.7, 2.2)}
      </>
    ),
  },
  bee: {
    ground: "#c4e9a8",
    face: (
      <>
        {pair(<ellipse cx="9" cy="21" rx="9" ry="6.5" fill="#fff" transform="rotate(28 9 21)" />)}
        {pair(line("M19.5 13C19 8 17 6 14 5", INK, 2.2))}
        {pair(<circle cx="13.5" cy="5" r="2.3" fill={INK} />)}
        <ellipse cx="24" cy="27" rx="13" ry="16" fill="#ffc21a" />
        <path
          fill={INK}
          d="M11.3 30h25.4c-.4 2-1 3.7-1.8 5.2H13.1c-.8-1.5-1.4-3.2-1.8-5.2zM16.5 39.5h15C29.5 42 27 43 24 43s-5.5-1-7.5-3.5z"
        />
        {eyes(18.5, 20.5, 2.7)}
        {line("M21 25q3 2.5 6 0")}
      </>
    ),
  },
  goat: {
    ground: "#c9b6f2",
    face: (
      <>
        {pair(line("M19 15C18 8 13 4 7 6", "#7a6a58", 4.5))}
        {pair(<path fill="#d9cdbd" d="M16 19C10 16 5 18 2 23c5 3 10 3 15 1z" />)}
        <path fill="#c9b99f" d="M19 36h10l-5 11z" />
        <path fill="#fffaf0" d="M24 12c7 0 10 4 10 11 0 9-4 18-10 18s-10-9-10-18c0-7 3-11 10-11z" />
        <path fill="#e8a79a" d="M20.5 33h7L24 37z" />
        {line("M24 37v1.5")}
        {eyes(18.5, 24.5)}
      </>
    ),
  },
  cat: {
    ground: "#ffbcd9",
    face: (
      <>
        <path fill="#3c3b52" d="M8 5l11 7h10l11-7 1 21c0 11-7 17-17 17S7 37 7 26z" />
        {pair(<path fill="#ff8fb3" d="M11 10.5l6 4-5.5 5z" />)}
        {pair(<ellipse cx="16" cy="25" rx="4.3" ry="4.7" fill="#b9f24a" />)}
        {pair(<ellipse cx="16.3" cy="25" rx="1.6" ry="4" fill={INK} />)}
        <path fill="#ff8fb3" d="M21 31.5h6L24 35z" />
        {line("M24 35c0 3-4 3.5-5 1.5M24 35c0 3 4 3.5 5 1.5", "#fff", 1.6)}
        {pair(line("M12 32L4 31M12 35.5L5 38", "#fff", 1.3))}
      </>
    ),
  },
  frog: {
    ground: "#ffe69a",
    face: (
      <>
        {pair(<circle cx="13.5" cy="14.5" r="8" fill="#3f9e3a" />)}
        <ellipse cx="24" cy="28" rx="19" ry="14.5" fill="#4cb845" />
        {pair(<circle cx="13.5" cy="14.5" r="5.3" fill="#fff" />)}
        {eyes(14.2, 14.8, 3)}
        {pair(<circle cx="10.5" cy="30" r="2.8" fill="#ff9d8a" />)}
        {pair(<circle cx="22" cy="24.5" r="1" fill="#23691f" />)}
        {line("M13 31q11 9 22 0", "#1d5a1a", 2.2)}
      </>
    ),
  },
  lion: {
    ground: "#ffb9a0",
    face: (
      <>
        <path
          fill="#a8480f"
          d="M24.0 6.5A5.6 5.6 0 0 1 34.0 9.4A5.6 5.6 0 0 1 40.8 17.3A5.6 5.6 0 0 1 42.3 27.6A5.6 5.6 0 0 1 38.0 37.1A5.6 5.6 0 0 1 29.2 42.8A5.6 5.6 0 0 1 18.8 42.8A5.6 5.6 0 0 1 10.0 37.1A5.6 5.6 0 0 1 5.7 27.6A5.6 5.6 0 0 1 7.2 17.3A5.6 5.6 0 0 1 14.0 9.4A5.6 5.6 0 0 1 24.0 6.5z"
        />
        {pair(<circle cx="13.5" cy="15" r="4" fill="#ffc75a" />)}
        <circle cx="24" cy="26" r="13" fill="#ffc75a" />
        <ellipse cx="24" cy="32" rx="6.5" ry="5" fill="#fff1d6" />
        <path fill={INK} d="M20.5 27.5h7L24 31.5z" />
        {line("M24 31.5v2M20.5 34.5q3.5 2 7 0")}
        {eyes(18, 23.5)}
      </>
    ),
  },
};
