import { Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { LANG_NAMES } from "~/lib/i18n";
import { useLangOrSaved } from "~/lib/lang-context";
import { chooseTheme, useIsDark } from "~/lib/theme";
import { Button } from "~/ui/button";
import { Flag } from "~/ui/flag";

/** The language and the theme in use, at the header's right. A press changes to the other one. */
export function HeaderSwitches() {
  const { lang, setLang, t } = useLangOrSaved();
  const isDark = useIsDark();
  const otherLang = lang === "bg" ? "en" : "bg";

  return (
    <div className="flex flex-1 justify-end">
      <div className="glass flex items-center rounded-full p-0.5">
        <Switch label={LANG_NAMES[otherLang]} onPress={() => setLang(otherLang)}>
          <Flag lang={lang} />
        </Switch>
        <Switch
          label={isDark ? t("themeLight") : t("themeDark")}
          onPress={() => chooseTheme(isDark ? "light" : "dark")}
        >
          {isDark ? <Moon /> : <Sun />}
        </Switch>
      </div>
    </div>
  );
}

interface SwitchProps {
  /** What a press changes to; the icon shows what is on now. */
  label: string;
  onPress: () => void;
  children: ReactNode;
}

function Switch({ label, onPress, children }: SwitchProps) {
  return (
    <Button
      onClick={onPress}
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      className="text-foreground [&>svg]:size-5"
    >
      {children}
    </Button>
  );
}
