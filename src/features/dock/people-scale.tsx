import type { CSSProperties } from "react";
import { type Scale, marksOf, numberAt, placeOnScale } from "~/game/people";
import { useLang } from "~/lib/lang-context";
import { formatNumber, shortNumber } from "~/lib/numbers";

/** Steps from one end to the other: finer than a finger. */
const STEPS = 400;

/** Where something stands over the track: the handle's middle never reaches the track's ends. */
function at(place: number): CSSProperties {
  return { left: `calc(var(--handle) / 2 + ${place} * (100% - var(--handle)))` };
}

interface PeopleScaleProps {
  scale: Scale;
  /** From 0 to 1; null until the player sets it. */
  place: number | null;
  onChange: (place: number) => void;
  /** The real number, once it is shown. */
  answer: number | null;
}

/** A slider over how many people there are, where every doubling takes the same room. */
export function PeopleScale({ scale, place, onChange, answer }: PeopleScaleProps) {
  const { lang, t } = useLang();
  const shown = place ?? 0.5;

  return (
    <div className="relative pb-5 [--handle:1.75rem]">
      <input
        type="range"
        className="people-scale"
        min={0}
        max={STEPS}
        value={Math.round(shown * STEPS)}
        onChange={(event) => onChange(Number(event.target.value) / STEPS)}
        // A tap where the handle already waits changes nothing by itself, but it is a choice.
        // A phone sends no click for it, so it's the lifted finger that counts.
        onPointerUp={() => onChange(shown)}
        disabled={answer !== null}
        aria-label={t("population")}
        aria-valuetext={place === null ? "?" : formatNumber(numberAt(scale, place), lang)}
        data-unset={place === null ? "" : null}
      />
      {answer !== null && (
        <span
          aria-hidden="true"
          className="bg-good pointer-events-none absolute top-0.5 h-9 w-1 -translate-x-1/2 rounded-full"
          style={at(placeOnScale(scale, answer))}
        />
      )}
      {marksOf(scale).map((mark) => (
        <span
          key={mark}
          aria-hidden="true"
          className="text-muted-foreground absolute bottom-0 -translate-x-1/2 text-xs whitespace-nowrap tabular-nums"
          style={at(placeOnScale(scale, mark))}
        >
          {shortNumber(mark, lang)}
        </span>
      ))}
    </div>
  );
}
