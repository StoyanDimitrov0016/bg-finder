import type { Lang } from "~/lib/i18n";
import type { Avatar } from "~/room/avatars";

/** The avatars' names, for screen readers. */
export const AVATAR_NAMES: Record<Lang, Record<Avatar, string>> = {
  bg: {
    bear: "Мечка",
    wolf: "Вълк",
    fox: "Лисица",
    eagle: "Орел",
    owl: "Бухал",
    hedgehog: "Таралеж",
    deer: "Елен",
    boar: "Глиган",
    turtle: "Костенурка",
    dolphin: "Делфин",
    duck: "Патица",
    bee: "Пчела",
    goat: "Коза",
    cat: "Котка",
    frog: "Жаба",
    lion: "Лъв",
  },
  en: {
    bear: "Bear",
    wolf: "Wolf",
    fox: "Fox",
    eagle: "Eagle",
    owl: "Owl",
    hedgehog: "Hedgehog",
    deer: "Deer",
    boar: "Boar",
    turtle: "Turtle",
    dolphin: "Dolphin",
    duck: "Duck",
    bee: "Bee",
    goat: "Goat",
    cat: "Cat",
    frog: "Frog",
    lion: "Lion",
  },
};
