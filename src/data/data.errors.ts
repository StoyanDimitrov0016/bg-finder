import { AppError } from "~/lib/app-error";

/** A generated data file came out empty where the game needs at least one entry. */
export class EmptyDataError extends AppError<"DATA_EMPTY"> {
  constructor(what: string) {
    super({
      code: "DATA_EMPTY",
      message: `No ${what} to choose from`,
      description: {
        bg: "Част от данните на играта липсва.",
        en: "Some of the game's data is missing.",
      },
    });
  }
}

/** The generated map data has no population for a place a game asks about. */
export class MissingPopulationError extends AppError<"DATA_POPULATION_MISSING"> {
  constructor(placeId: string) {
    super({
      code: "DATA_POPULATION_MISSING",
      message: `The map data has no population for ${placeId}`,
      description: {
        bg: "Част от данните на играта липсва.",
        en: "Some of the game's data is missing.",
      },
    });
  }
}

/** The generated metro data (`src/data/metro.json`) lacks a line the map draws. */
export class MissingMetroLineError extends AppError<"DATA_METRO_LINE_MISSING"> {
  constructor(lineId: string) {
    super({
      code: "DATA_METRO_LINE_MISSING",
      message: `The metro data has no line ${lineId}`,
      description: {
        bg: "Картата на метрото не се зареди изцяло.",
        en: "The metro map didn't load completely.",
      },
    });
  }
}
