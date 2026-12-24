/** The avatars a guest picks from, by name; features/room/avatar.tsx draws them. */
export const AVATARS = [
  "bear",
  "wolf",
  "fox",
  "eagle",
  "owl",
  "hedgehog",
  "deer",
  "boar",
  "turtle",
  "dolphin",
  "duck",
  "bee",
  "goat",
  "cat",
  "frog",
  "lion",
] as const;
export type Avatar = (typeof AVATARS)[number];
