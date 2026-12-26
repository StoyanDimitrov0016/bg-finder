import { cn } from "cn";
import { Map as MapIcon, MountainSnow, TramFront } from "lucide-react";
import { useState } from "react";
import type { Level } from "~/data/regions";
import { LEVEL_GROUPS, type LevelGroup, groupOf } from "~/game/levels";
import { useLang } from "~/lib/lang-context";
import { CHOICE_CARD } from "~/ui/segment-styles";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

const GROUPS = [
  { id: "territory", Icon: MapIcon },
  { id: "transport", Icon: TramFront },
  { id: "nature", Icon: MountainSnow },
] as const satisfies Array<{ id: LevelGroup; Icon: typeof MapIcon }>;

interface LevelTabsProps {
  label: string;
  value: Level;
  onChange: (level: Level) => void;
}

/** What to play or look at: what it is about, as headings to choose from, then its levels. */
export function LevelTabs({ label, value, onChange }: LevelTabsProps) {
  const { t } = useLang();
  // Going back to a group finds the level that was chosen in it.
  const [last, setLast] = useState<Partial<Record<LevelGroup, Level>>>({});
  const group = groupOf(value);

  function openGroup(next: LevelGroup) {
    setLast({ ...last, [group]: value });
    onChange(last[next] ?? LEVEL_GROUPS[next][0]);
  }

  return (
    <div className="flex shrink-0 flex-col gap-2">
      <ToggleGroup
        label={label}
        value={group}
        onChange={(next) => next && openGroup(next)}
        className="h-8 justify-around"
      >
        {GROUPS.map(({ id, Icon }) => (
          <ToggleGroupItem
            key={id}
            value={id}
            className="tap-area text-muted-foreground hover:text-foreground aria-pressed:text-foreground aria-pressed:[&>svg]:text-success flex items-center gap-1.5 rounded-md px-2 text-sm font-semibold @md:text-[15px]"
          >
            <Icon className="size-4.5 max-[23.5rem]:hidden" />
            {t(id)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ToggleGroup
        label={t(group)}
        value={value}
        // One is always chosen: pressing it again changes nothing.
        onChange={(next) => next && onChange(next)}
        className="gap-1.5"
      >
        {LEVEL_GROUPS[group].map((level: Level) => (
          <ToggleGroupItem
            key={level}
            value={level}
            className={cn(
              CHOICE_CARD,
              "h-11 min-w-0 flex-auto truncate px-1.5 text-[13px] font-semibold @max-xs:px-0.5 @max-xs:text-xs @sm:text-sm",
            )}
          >
            {t(level)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
