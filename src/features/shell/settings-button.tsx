import { Settings } from "lucide-react";
import { useState } from "react";
import { useLangOrSaved } from "~/lib/lang-context";
import { Button } from "~/ui/button";
import { OnceOpened } from "~/ui/once-opened";
import { SettingsSheet } from "./lazy-sheets";

/** The gear at the header's right, and the sheet it opens. */
export function SettingsButton() {
  const { t } = useLangOrSaved();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-1 justify-end">
      <Button
        variant="ghost"
        size="icon-sm"
        className="glass size-9"
        aria-label={t("settings")}
        title={t("settings")}
        onPointerEnter={() => void SettingsSheet.preload?.()}
        onClick={() => setOpen(true)}
      >
        <Settings />
      </Button>
      <OnceOpened open={open}>
        <SettingsSheet open={open} onClose={() => setOpen(false)} />
      </OnceOpened>
    </div>
  );
}
