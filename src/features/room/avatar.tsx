import { cn } from "cn";
import type { Avatar as AvatarName } from "~/room/avatars";
import { LOOKS } from "./avatar-faces";

interface AvatarProps {
  name: AvatarName;
  className: string;
}

/** A preset avatar: an animal on a coloured disc. The name beside it says who it is. */
export function Avatar({ name, className }: AvatarProps) {
  const { face, ground } = LOOKS[name];

  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("shrink-0 overflow-hidden rounded-full", className)}
    >
      <path fill={ground} d="M0 0h48v48H0z" />
      {face}
    </svg>
  );
}
