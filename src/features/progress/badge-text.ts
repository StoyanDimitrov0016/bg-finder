import type { Lang } from "~/lib/i18n";
import type { Badge } from "~/progress/badges";

interface BadgeText {
  name: string;
  /** What wins it. */
  how: string;
}

/** Each badge's name and what it takes, in both languages. */
export const BADGE_TEXT: Record<Lang, Record<Badge, BadgeText>> = {
  bg: {
    firstGame: { name: "На път", how: "Дайте първия си верен отговор" },
    shortest: { name: "Напряко", how: "Минете път с най-малкото възможни опити" },
    bullseye: { name: "Право в целта", how: "Сложете карфица до 1 км от града" },
    platesPerfect: { name: "Катаджия", how: "Познайте всички номера от първия път" },
    provincesAll: { name: "Областен управител", how: "Изредете всичките 28 области" },
    metroAll: { name: "Машинист", how: "Изредете всички метростанции" },
    provincesFast: { name: "Светкавица", how: "Изредете 28-те области за под 2 минути" },
    week: { name: "Цяла седмица", how: "Играйте предизвикателството 7 дни подред" },
    level10: { name: "Ветеран", how: "Стигнете ниво 10" },
    municipalities100: { name: "Стотник", how: "Научете 100 общини" },
    month: { name: "Без почивен ден", how: "Играйте предизвикателството 30 дни подред" },
    municipalitiesAll: { name: "Жив атлас", how: "Научете всичките 265 общини" },
  },
  en: {
    firstGame: { name: "On the road", how: "Get your first answer right" },
    shortest: { name: "Shortcut", how: "Finish a route in the fewest guesses possible" },
    bullseye: { name: "Bullseye", how: "Drop a pin within 1 km of the city" },
    platesPerfect: { name: "Traffic cop", how: "Get every plate right on the first try" },
    provincesAll: { name: "Governor", how: "Name all 28 provinces" },
    metroAll: { name: "Train driver", how: "Name every metro station" },
    provincesFast: { name: "Lightning", how: "Name the 28 provinces in under 2 minutes" },
    week: { name: "A whole week", how: "Play the daily challenge 7 days in a row" },
    level10: { name: "Veteran", how: "Reach level 10" },
    municipalities100: { name: "Centurion", how: "Learn 100 municipalities" },
    month: { name: "No days off", how: "Play the daily challenge 30 days in a row" },
    municipalitiesAll: { name: "Living atlas", how: "Learn all 265 municipalities" },
  },
};
