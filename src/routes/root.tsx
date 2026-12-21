import { Outlet, createRootRoute } from "@tanstack/react-router";
import { Suspense, lazy } from "react";
import { ErrorPage } from "~/features/shell/error-page";
import { NotFoundPage } from "~/features/shell/not-found-page";
import { LangProvider } from "~/lib/lang-context";

// Dev only: the production build drops the import along with the branch.
const RouterDevtools = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import("@tanstack/react-router-devtools");
      return { default: module.TanStackRouterDevtools };
    })
  : null;

export const rootRoute = createRootRoute({
  component: Root,
  notFoundComponent: NotFoundPage,
  // Used when the shell itself fails; the page needs no provider, so it still has a header.
  errorComponent: ErrorPage,
});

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
