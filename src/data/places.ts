import { cityById } from "./cities";
import { stationById } from "./metro";
import { regionById } from "./regions";

/** Whatever a game asks about, by id: a province, a municipality, a city or a metro station. */
export function placeById(id: string | null) {
  if (!id) {
    return null;
  }

  return regionById(id) ?? cityById(id) ?? stationById(id);
}

export function placeName(id: string | null, lang: "bg" | "en") {
  const place = placeById(id);
  if (!place) {
    return "";
  }

  return lang === "bg" ? place.nameBg : place.nameEn;
}
