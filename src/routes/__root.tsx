import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { type ReactNode, Suspense, lazy } from "react";
import { ErrorPage } from "~/features/shell/error-page";
import { NotFoundPage } from "~/features/shell/not-found-page";
import { LangProvider } from "~/lib/lang-context";
import appCss from "~/styles/app.css?url";

// Dev only: the production build drops the import along with the branch.
const RouterDevtools = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import("@tanstack/react-router-devtools");
      return { default: module.TanStackRouterDevtools };
    })
  : null;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#0b1220" },
      { title: "BG Finder" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg?v=3", type: "image/svg+xml" },
    ],
  }),
  // The game lives in the browser (saved settings, the player's language, the map), so only the
  // document around it is rendered ahead.
  ssr: false,
  shellComponent: Document,
  component: Root,
  notFoundComponent: NotFoundPage,
  // Used when the shell itself fails; the page needs no provider, so it still has a header.
  errorComponent: ErrorPage,
});

/** The page itself, the same for every address. LangProvider then sets the real language. */
function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="bg" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function Root() {
  return (
    <LangProvider>
      <Outlet />
      {RouterDevtools && (
        <Suspense>
          <RouterDevtools position="bottom-left" />
        </Suspense>
      )}
    </LangProvider>
  );
}
