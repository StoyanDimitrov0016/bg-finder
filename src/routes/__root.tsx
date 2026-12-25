import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { type ReactNode, Suspense, lazy, useEffect } from "react";
import { ErrorPage } from "~/features/shell/error-page";
import { NotFoundPage } from "~/features/shell/not-found-page";
import { LangProvider } from "~/lib/lang-context";
import { THEME_COLORS, THEME_SCRIPT, paintBrowserBar, useTheme } from "~/lib/theme";
import appCss from "~/styles/app.css?url";

/** Where the game lives: a link's picture needs its full address. */
const SITE = "https://bg-finder.stoyandim.workers.dev";
const DESCRIPTION =
  "Игра за географията на България: области, общини, автомобилни номера, градове от сателит и софийското метро. Сами или с приятели, без регистрация.";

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
      { name: "theme-color", content: THEME_COLORS.light, media: "(prefers-color-scheme: light)" },
      { name: "theme-color", content: THEME_COLORS.dark, media: "(prefers-color-scheme: dark)" },
      { title: "BG Finder" },
      { name: "description", content: DESCRIPTION },
      // The card a chat shows for a link. Every address serves the same page, so it's one card.
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "BG Finder" },
      { property: "og:title", content: "BG Finder: познавате ли България?" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:image", content: `${SITE}/og.jpg` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg?v=3", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      // Lets a phone or a computer install the game as an app.
      { rel: "manifest", href: "/manifest.webmanifest" },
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
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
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
  const theme = useTheme();

  useEffect(
    function followTheme() {
      paintBrowserBar(theme);
    },
    [theme],
  );

  return (
    <LangProvider>
      {/* Who asked their system for less motion gets fades instead of slides. */}
      <MotionConfig reducedMotion="user">
        <Outlet />
      </MotionConfig>
      {RouterDevtools && (
        <Suspense>
          <RouterDevtools position="bottom-left" />
        </Suspense>
      )}
    </LangProvider>
  );
}
