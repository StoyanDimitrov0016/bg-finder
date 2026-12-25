import { type ReactNode, createContext, use, useEffect, useState } from "react";
import { MissingProviderError } from "./app-error";
import { type Lang, LangSchema, type Translate, translator } from "./i18n";
import { readStored, writeStored } from "./storage";

const LANG_KEY = "lang";

function loadLang(): Lang {
  return readStored(LANG_KEY, LangSchema) ?? (navigator.language.startsWith("bg") ? "bg" : "en");
}

interface LangValue {
  lang: Lang;
  /** The interface's strings in `lang`. */
  t: Translate;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangValue | null>(null);

interface LangProviderProps {
  children: ReactNode;
}

/** The interface and map language for everything below, remembered between visits. */
export function LangProvider({ children }: LangProviderProps) {
  const [lang, setLangState] = useState(loadLang);

  // Screen readers and the browser's own translate offer go by the page's language.
  useEffect(
    function syncDocumentLang() {
      document.documentElement.lang = lang;
    },
    [lang],
  );

  function setLang(next: Lang) {
    writeStored(LANG_KEY, next);
    setLangState(next);
  }

  // The React Compiler memoizes this object (it changes only with `lang`), which this rule
  // can't see.
  // oxlint-disable-next-line react/jsx-no-constructed-context-values
  return <LangContext value={{ lang, t: translator(lang), setLang }}>{children}</LangContext>;
}

/** The language, its strings, and the way to change it. */
export function useLang() {
  const value = use(LangContext);
  if (!value) {
    throw new MissingProviderError("useLang", "LangProvider");
  }

  return value;
}

/**
 * Like useLang, but never fails: with no provider above it, it reads the saved language, and a
 * switch saves the choice and reloads. For the error page and the header it shows, which must
 * render even when the rest of the app (the provider included) did not.
 */
export function useLangOrSaved(): LangValue {
  const value = use(LangContext);
  if (value) {
    return value;
  }

  const lang = loadLang();
  return {
    lang,
    t: translator(lang),
    setLang: (next) => {
      writeStored(LANG_KEY, next);
      window.location.reload();
    },
  };
}
