import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { type VariantProps, cva } from "class-variance-authority";
import { cn } from "cn";

/** Also for links that look like buttons: `<Link className={buttonVariants({ ... })}>`. */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border font-medium whitespace-nowrap transition outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** The main action of a panel or page: start, again, confirm, enter. */
        default:
          "border-transparent bg-primary font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90 active:scale-[0.98]",
        /** The other action beside it: the menu, leave, change the game. */
        outline: "border-border text-foreground/85 hover:bg-foreground/8",
        /** Quiet ones, such as skip, back and the header's icons. */
        ghost:
          "border-transparent text-muted-foreground hover:bg-foreground/8 hover:text-foreground",
        /** A frosted pill on a map. */
        chip: "rounded-full border-foreground/15 bg-card/85 text-foreground backdrop-blur-md hover:bg-card",
        /** Practice, in the colour of what's still being learned. */
        practice: "border-fair/40 bg-fair/10 text-warning hover:bg-fair/20",
      },
      size: {
        default: "px-4 py-2.5 text-sm",
        /** Fills its row, tall enough for a thumb. */
        lg: "short:py-2 min-w-0 p-3 text-base",
        sm: "gap-1.5 px-3 py-2 text-sm",
        icon: "size-10 text-base",
        /** Round, in the header and beside titles. A finger may land a little outside. */
        "icon-sm": "tap-area size-8 rounded-full",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

interface ButtonProps extends ButtonPrimitive.Props, VariantProps<typeof buttonVariants> {
  className?: string;
}

export function Button({ className = "", variant, size, ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
