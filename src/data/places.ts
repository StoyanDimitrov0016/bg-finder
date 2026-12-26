import { groupBy } from "~/lib/group-by";
import { cityById } from "./cities";
import { MissingPopulationError } from "./data.errors";
import { stationById } from "./metro";
import { natureById } from "./nature";
import { roadById, trainStationById } from "./transport";
import { municipalities, regionById, regionName } from "./regions";

/** Whatever a game asks about, by its id. */
export function placeById(id: string | null) {
  if (!id) {
    return null;
  }

  return (
    regionById(id) ??
    cityById(id) ??
    stationById(id) ??
    roadById(id) ??
    trainStationById(id) ??
    natureById(id)
  );
}

/** How many people live in a province, a municipality or a city. */
export function populationOf(id: string) {
  const place = regionById(id) ?? cityById(id);
  if (!place) {
    throw new MissingPopulationError(id);
  }

  return place.population;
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
