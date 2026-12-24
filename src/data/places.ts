import { groupBy } from "~/lib/group-by";
import { cityById } from "./cities";
import { stationById } from "./metro";
import { municipalities, regionById, regionName } from "./regions";

/** Whatever a game asks about, by id: a province, a municipality, a city or a metro station. */
export function placeById(id: string | null) {
  if (!id) {
    return null;
  }

  return regionById(id) ?? cityById(id) ?? stationById(id);
}

/** Two municipalities are called Byala; the province tells them apart. */
const sharedNames = new Set(
  [...groupBy(municipalities, (region) => region.nameBg).values()]
    .filter((same) => same.length > 1)
    .flatMap((same) => same.map((region) => region.id)),
);

export function placeName(id: string | null, lang: "bg" | "en") {
  const place = placeById(id);
  if (!place) {
    return "";
  }

  const name = lang === "bg" ? place.nameBg : place.nameEn;
  const region = sharedNames.has(place.id) ? regionById(place.id) : null;
  const province = region?.province ? regionById(region.province) : null;
  return province ? `${name} (${regionName(province, lang)})` : name;
}
