import { MapIcon, Satellite } from "lucide-react";
import type { MetroStyle } from "~/game/state";
import { useLang } from "~/lib/lang-context";
import { MapChip } from "~/ui/map-chip";

interface StyleChipProps {
  style: MetroStyle;
  onChange: (style: MetroStyle) => void;
}

/** Changes the map between drawn and from space; it says what it changes to. */
export function StyleChip({ style, onChange }: StyleChipProps) {
  const { t } = useLang();

  return style === "drawn" ? (
    <MapChip icon={<Satellite />} onClick={() => onChange("satellite")}>
      {t("satelliteStyle")}
    </MapChip>
  ) : (
    <MapChip icon={<MapIcon />} onClick={() => onChange("drawn")}>
      {t("drawnStyle")}
    </MapChip>
  );
}
