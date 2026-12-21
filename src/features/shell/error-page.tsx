import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { describeError } from "~/lib/app-error";
import { useLangOrSaved } from "~/lib/lang-context";
import { StatusPage } from "./status-page";

/**
 * Shown when the game page fails to render. It sits inside the root layout, so the header and
 * the language stay; the game's own state is what failed, so it isn't used here. An AppError
 * brings its own description and code; anything else gets the general hint.
 */
export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const { lang, t } = useLangOrSaved();
  const router = useRouter();
  const shown = describeError(error, lang);

  // Clears the boundary and renders the page again; reruns the route's checks too.
  function retry() {
    reset();
    void router.invalidate();
  }

  return (
    <StatusPage
      icon={<TriangleAlert className="size-8 text-amber-300" />}
      title={t.errorTitle}
      hint={shown.description ?? t.errorHint}
    >
      <code
        title={shown.message}
        className="w-full truncate rounded-lg bg-black/30 px-3 py-2 text-xs text-rose-300"
      >
        {shown.code && <span className="font-semibold text-rose-200">{shown.code} · </span>}
        {shown.message}
      </code>
      <div className="flex w-full gap-2">
        <button
          type="button"
          onClick={retry}
          className="btn-primary flex flex-1 items-center justify-center gap-2 py-2.5"
        >
          <RotateCcw className="size-4" />
          {t.errorRetry}
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex-1 rounded-xl border border-white/10 py-2.5 font-semibold text-slate-200 transition hover:bg-white/5"
        >
          {t.errorReload}
        </button>
      </div>
    </StatusPage>
  );
}
