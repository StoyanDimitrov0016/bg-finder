import { Moon, Sun } from "lucide-react";
import { LANG_NAMES } from "~/lib/i18n";
import { useLangOrSaved } from "~/lib/lang-context";
import { chooseTheme, useIsDark } from "~/lib/theme";
import { Flag } from "~/ui/flag";
import { IconSwitch } from "~/ui/icon-switch";

/** The language and the theme, one press each, at the header's right. */
export function HeaderSwitches() {
  const { lang, setLang, t } = useLangOrSaved();
  const isDark = useIsDark();

  return (
    <div className="flex flex-1 justify-end">
      <div className="glass flex items-center rounded-full p-0.5 sm:gap-2">
        <IconSwitch
          label={t("language")}
          value={lang}
          onChange={setLang}
          options={[
            { value: "bg", label: LANG_NAMES.bg, icon: <Flag lang="bg" /> },
            { value: "en", label: LANG_NAMES.en, icon: <Flag lang="en" /> },
          ]}
        />
        <IconSwitch
          label={t("appearance")}
          value={isDark ? "dark" : "light"}
          onChange={chooseTheme}
          options={[
            { value: "light", label: t("themeLight"), icon: <Sun /> },
            { value: "dark", label: t("themeDark"), icon: <Moon /> },
          ]}
        />
      </div>
    </div>
  );
}
