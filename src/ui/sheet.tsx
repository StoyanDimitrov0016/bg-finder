import { Drawer } from "@base-ui/react/drawer";
import { cn } from "cn";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useMediaQuery } from "~/lib/use-media-query";
import { Button } from "./button";

/** Upright and narrow: a sheet comes from the bottom, where the thumb is. */
const PHONE = "(max-width: 40rem) and (orientation: portrait)";

const PLACES = {
  bottom:
    "inset-x-0 bottom-[calc(100dvh-var(--screen-h,100dvh)-var(--screen-top,0px))] max-h-[calc(var(--screen-h,100dvh)-1rem)] translate-y-(--drawer-swipe-movement-y) rounded-t-3xl border-t pb-[env(safe-area-inset-bottom)] data-ending-style:translate-y-full data-starting-style:translate-y-full",
  side: "short:inset-y-3 short:max-h-none short:w-(--dock-w) top-14 right-3 max-h-[calc(100dvh-4.25rem)] w-96 max-w-[calc(100vw-1.5rem)] translate-x-(--drawer-swipe-movement-x) rounded-3xl border data-ending-style:translate-x-[calc(100%+0.75rem)] data-starting-style:translate-x-[calc(100%+0.75rem)]",
};

/**
 * Tells the page how much of it an open sheet takes, so the map can keep clear: `--sheet-h` from
 * below, `--sheet-w` from the side.
 */
function reserveRoom(sheet: HTMLElement | null) {
  const page = document.documentElement.style;
  const observer = new ResizeObserver(() => {
    const side = sheet?.dataset["place"] === "side";
    page.setProperty("--sheet-h", side ? "0px" : `${sheet?.offsetHeight ?? 0}px`);
    page.setProperty("--sheet-w", side ? `${(sheet?.offsetWidth ?? 0) + 12}px` : "0px");
  });
  if (sheet) {
    observer.observe(sheet);
  }

  return function giveRoomBack() {
    observer.disconnect();
    page.removeProperty("--sheet-h");
    page.removeProperty("--sheet-w");
  };
}

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  /** The page behind stays in use, and the map makes room. */
  besideMap?: boolean;
  children: ReactNode;
}

/**
 * A panel over the game: on a phone it slides up from the bottom and a swipe down puts it away,
 * elsewhere it stands at the right. One component in both places, so turning the phone keeps
 * whatever was typed.
 */
export function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  besideMap = false,
  children,
}: SheetProps) {
  const place = useMediaQuery({ query: PHONE }) ? "bottom" : "side";
  // The sheet's code arrives when it's already meant to be open. Drawn closed first, it slides in.
  const [drawn, setDrawn] = useState(false);

  useEffect(function slideInOnceDrawn() {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return function cancelFrame() {
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <Drawer.Root
      open={open && drawn}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
      modal={!besideMap}
      disablePointerDismissal={besideMap}
      swipeDirection={place === "bottom" ? "down" : "right"}
    >
      <Drawer.Portal>
        {!besideMap && (
          <Drawer.Backdrop className="fixed inset-0 z-40 bg-black/40 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0" />
        )}
        <Drawer.Viewport className="pointer-events-none fixed inset-0 z-50">
          <Drawer.Popup
            ref={open && besideMap ? reserveRoom : null}
            data-place={place}
            className={cn(
              "border-border bg-popover text-popover-foreground shadow-shade pointer-events-auto absolute flex flex-col shadow-2xl transition-[translate,opacity] duration-350 ease-[cubic-bezier(0.32,0.72,0,1)] outline-none data-swiping:duration-0 motion-reduce:translate-none motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:opacity-0",
              PLACES[place],
            )}
          >
            {place === "bottom" && (
              <div
                aria-hidden="true"
                className="bg-foreground/20 mx-auto mt-2 h-1 w-9 shrink-0 rounded-full"
              />
            )}
            <div className="flex shrink-0 items-center justify-between gap-2 pt-2 pr-3 pl-4">
              <Drawer.Title className="flex min-w-0 items-center gap-2 truncate text-lg font-semibold">
                {title}
              </Drawer.Title>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={closeLabel}
                title={closeLabel}
                onClick={onClose}
              >
                <X />
              </Button>
            </div>
            <Drawer.Content className="@container min-h-0 overflow-y-auto overscroll-contain px-4 pt-2 pb-4">
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
