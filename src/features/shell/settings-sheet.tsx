import type { ReactNode } from "react";
import { LANGS, LANG_NAMES } from "~/lib/i18n";
import { useLangOrSaved } from "~/lib/lang-context";
import { THEMES, setTheme, useTheme } from "~/lib/theme";
import { Segmented } from "~/ui/segmented";
import { Sheet } from "~/ui/sheet";

const THEME_LABELS = {
  system: "themeSystem",
  light: "themeLight",
  dark: "themeDark",
} as const;

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

/** What a player sets once: the language and the look. The game's own options are in its menu. */
export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const { lang, setLang, t } = useLangOrSaved();
  const theme = useTheme();

  return (
    <Sheet open={open} onClose={onClose} title={t("settings")} closeLabel={t("close")}>
      <div className="flex flex-col gap-4">
        <Setting label={t("language")}>
          <Segmented
            label={t("language")}
            value={lang}
            onChange={setLang}
            options={LANGS.map((value) => ({ value, label: LANG_NAMES[value] }))}
          />
        </Setting>
        <Setting label={t("appearance")}>
          <Segmented
            label={t("appearance")}
            value={theme}
            onChange={setTheme}
            options={THEMES.map((value) => ({ value, label: t(THEME_LABELS[value]) }))}
          />
        </Setting>
        <p className="text-muted-foreground text-center text-xs text-balance">{t("sources")}</p>
      </div>
    </Sheet>
  );
}

interface SettingProps {
  label: string;
  children: ReactNode;
}

function Setting({ label, children }: SettingProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-muted-foreground text-sm">{label}</span>
      {children}
    </div>
  );
}
