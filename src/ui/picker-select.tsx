import { Select } from "@base-ui/react/select";
import { cn } from "cn";
import { Check } from "lucide-react";
import { useState } from "react";
import { useCloseRequest } from "~/lib/use-close-request";
import { PICKER_BUTTON, PickerFace, type PickerOption, type PickerProps } from "./picker-face";

const ITEM =
  "data-highlighted:bg-foreground/7 flex min-h-9.5 cursor-default items-center rounded-lg text-sm outline-none select-none";
const IN_ROW =
  "text-muted-foreground data-selected:bg-foreground/10 data-selected:text-foreground flex-1 justify-center px-2 font-medium";

interface PickerSelectProps extends PickerProps {
  /** It was pressed before this code had arrived. */
  startOpen: boolean;
}

/** The button with its list, over whatever is above it. */
export function PickerSelect({
  label,
  icon,
  children,
  groups,
  chosen,
  multiple = false,
  onPick,
  className = "",
  startOpen,
}: PickerSelectProps) {
  const [open, setOpen] = useState(startOpen);
  useCloseRequest({ open, onClose: () => setOpen(false) });

  function pick(next: string[]) {
    const pressed =
      next.find((id) => !chosen.includes(id)) ?? chosen.find((id) => !next.includes(id));
    if (pressed) {
      onPick(pressed);
    }

    if (!multiple) {
      setOpen(false);
    }
  }

  return (
    <Select.Root
      multiple
      modal={false}
      open={open}
      onOpenChange={(next) => setOpen(next)}
      value={chosen}
      onValueChange={pick}
    >
      <Select.Trigger aria-label={label} className={cn(PICKER_BUTTON, className)}>
        <PickerFace icon={icon}>{children}</PickerFace>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          side="top"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          alignItemWithTrigger={false}
          className="z-1100 outline-none"
        >
          <Select.Popup className="border-border bg-popover text-popover-foreground shadow-shade max-h-(--available-height) max-w-(--available-width) min-w-[max(var(--anchor-width),13rem)] origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-2xl border p-1.5 shadow-2xl transition outline-none data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0">
            {groups.map((group) => (
              <Select.Group
                key={group.id}
                className="not-first:border-border not-first:mt-1.5 not-first:border-t not-first:pt-1.5"
              >
                {group.label && (
                  <Select.GroupLabel className="text-muted-foreground px-2.5 pt-1 pb-0.5 text-xs font-medium first-letter:uppercase">
                    {group.label}
                  </Select.GroupLabel>
                )}
                <div className={group.inRow ? "flex gap-1 px-1 py-0.5" : ""}>
                  {group.options.map((option) =>
                    group.inRow ? (
                      <Select.Item key={option.id} value={option.id} className={cn(ITEM, IN_ROW)}>
                        <Select.ItemText>{option.name}</Select.ItemText>
                      </Select.Item>
                    ) : (
                      <PickerRow key={option.id} option={option} />
                    ),
                  )}
                </div>
              </Select.Group>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

interface PickerRowProps {
  option: PickerOption;
}

function PickerRow({ option }: PickerRowProps) {
  const { id, name, hint, lead } = option;

  return (
    <Select.Item value={id} className={cn(ITEM, "gap-2.5 px-2.5 py-1.5")}>
      {lead && (
        <span className="text-muted-foreground grid w-5 shrink-0 place-items-center [&>svg]:size-4.5">
          {lead}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <Select.ItemText className="block font-medium">{name}</Select.ItemText>
        {hint && <span className="text-muted-foreground block text-xs">{hint}</span>}
      </span>
      <span className="grid size-4 shrink-0 place-items-center">
        <Select.ItemIndicator>
          <Check className="text-success size-4" strokeWidth={2.5} />
        </Select.ItemIndicator>
      </span>
    </Select.Item>
  );
}
