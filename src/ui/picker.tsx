import { lazyRouteComponent } from "@tanstack/react-router";
import { cn } from "cn";
import { Suspense, useState } from "react";
import { PICKER_BUTTON, PickerFace, type PickerProps } from "./picker-face";

// The lists are a tenth of the page's code: the buttons stand there first, and can be pressed.
const PickerSelect = lazyRouteComponent(() => import("./picker-select"), "PickerSelect");

/** A button with a list to choose from. */
export function Picker(props: PickerProps) {
  const [pressed, setPressed] = useState(false);
  const { label, icon, children, className } = props;

  return (
    <Suspense
      fallback={
        <button
          type="button"
          aria-label={label}
          aria-haspopup="listbox"
          onClick={() => setPressed(true)}
          className={cn(PICKER_BUTTON, className)}
        >
          <PickerFace icon={icon}>{children}</PickerFace>
        </button>
      }
    >
      <PickerSelect {...props} startOpen={pressed} />
    </Suspense>
  );
}
