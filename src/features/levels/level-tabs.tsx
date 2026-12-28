import { Map as MapIcon, TramFront } from "lucide-react";
import { useState } from "react";
import type { Level } from "~/data/regions";
import { LEVEL_GROUPS, type LevelGroup, groupOf } from "~/game/levels";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

const GROUPS = [
  { id: "territory", Icon: MapIcon },
  { id: "transport", Icon: TramFront },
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
    <div className="flex flex-col gap-2">
      <ToggleGroup
        label={label}
        value={group}
        onChange={(next) => next && openGroup(next)}
        className="gap-5 px-1.5"
      >
        {GROUPS.map(({ id, Icon }) => (
          <ToggleGroupItem
            key={id}
            value={id}
            className="tap-area text-muted-foreground/80 hover:text-foreground aria-pressed:text-foreground flex items-center gap-1.5 rounded-md text-[15px] font-semibold"
          >
            <Icon className="size-4.5" />
            {t(id)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Segmented
        label={t(group)}
        value={value}
        onChange={onChange}
        options={LEVEL_GROUPS[group].map((level: Level) => ({ value: level, label: t(level) }))}
      />
    </div>
  );
}
