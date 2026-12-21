import { Link } from "@tanstack/react-router";
import { MapPinOff } from "lucide-react";
import { useLang } from "~/lib/lang-context";
import { StatusPage } from "./status-page";

/** An address the app has no page for. */
export function NotFoundPage() {
  const { t } = useLang();

  return (
    <StatusPage
      icon={<MapPinOff className="size-8 text-slate-500" />}
      title={t.notFoundTitle}
      hint={t.notFoundHint}
    >
      <Link to="/" className="btn-primary w-full py-2.5">
        {t.notFoundBack}
      </Link>
    </StatusPage>
  );
}
