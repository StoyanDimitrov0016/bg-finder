import type { Avatar as AvatarName } from "~/room/avatars";

const LOOKS: Record<AvatarName, { face: string; ground: string }> = {
  bear: { face: "🐻", ground: "#7c4a21" },
  wolf: { face: "🐺", ground: "#475569" },
  fox: { face: "🦊", ground: "#9a3412" },
  eagle: { face: "🦅", ground: "#1d4ed8" },
  owl: { face: "🦉", ground: "#4c1d95" },
  hedgehog: { face: "🦔", ground: "#3f6212" },
  deer: { face: "🦌", ground: "#166534" },
  boar: { face: "🐗", ground: "#57534e" },
  turtle: { face: "🐢", ground: "#0f766e" },
  dolphin: { face: "🐬", ground: "#0369a1" },
  duck: { face: "🦆", ground: "#0e7490" },
  bee: { face: "🐝", ground: "#a16207" },
  goat: { face: "🐐", ground: "#334155" },
  cat: { face: "🐱", ground: "#86198f" },
  frog: { face: "🐸", ground: "#14532d" },
  lion: { face: "🦁", ground: "#b45309" },
};

interface AvatarProps {
  name: AvatarName;
  className?: string;
}

/** A preset avatar: an animal on a coloured disc. The name beside it says who it is. */
export function Avatar({ name, className = "size-7 text-base" }: AvatarProps) {
  const { face, ground } = LOOKS[name];
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full leading-none ${className}`}
      style={{ backgroundColor: ground }}
    >
      {face}
    </span>
  );
}
