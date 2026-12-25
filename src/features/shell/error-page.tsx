import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { describeError } from "~/lib/app-error";
import { useLangOrSaved } from "~/lib/lang-context";
import { StatusPage } from "./status-page";
import { Button } from "~/ui/button";

/**
 * Shown when the game page fails to render. It sits inside the root layout, so the header and
 * the language stay; the game's own state is what failed, so it isn't used here. An AppError
 * brings its own description and code; anything else shows just the title.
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
      icon={<TriangleAlert className="text-warning size-8" />}
      title={t("errorTitle")}
      hint={shown.description}
    >
      <code
        title={shown.message}
        className="bg-field text-destructive w-full truncate rounded-lg px-3 py-2 text-xs"
      >
        {shown.code && <span className="text-destructive font-semibold">{shown.code}: </span>}
        {shown.message}
      </code>
      <div className="flex w-full gap-2">
        <Button onClick={retry} className="flex-1">
          <RotateCcw />
          {t("errorRetry")}
        </Button>
        <Button variant="outline" className="flex-1" onClick={() => window.location.reload()}>
          {t("errorReload")}
        </Button>
      </div>
    </StatusPage>
  );
}
