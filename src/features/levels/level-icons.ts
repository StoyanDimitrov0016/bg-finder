import {
  Building2,
  Map as MapIcon,
  Mountain,
  Puzzle,
  RectangleEllipsis,
  Signpost,
  TrainFront,
  TramFront,
  Waves,
} from "lucide-react";
import type { Level } from "~/data/regions";

export const LEVEL_ICONS: Record<Level, typeof MapIcon> = {
  provinces: MapIcon,
  municipalities: Puzzle,
  cities: Building2,
  plates: RectangleEllipsis,
  roads: Signpost,
  trains: TrainFront,
  metro: TramFront,
  rivers: Waves,
  mountains: Mountain,
};
