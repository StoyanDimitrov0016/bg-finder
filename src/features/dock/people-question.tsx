interface PeopleQuestionProps {
  /** The question in full, for screen readers. */
  question: string;
  name: string;
  /** The number beside the name; "?" until there is one. */
  people: string | null;
  /** Whether that is the real number, and not the player's. */
  told: boolean;
}

/** The place an estimate asks about, with the number the player has set, then the real one. */
export function PeopleQuestion({ question, name, people, told }: PeopleQuestionProps) {
  return (
    <div className="flex items-baseline justify-center gap-3 text-xl font-semibold @md:text-3xl">
      <span className="sr-only">{question}</span>
      <span aria-hidden="true" className="truncate">
        {name}
      </span>
      <output
        className="data-unset:text-muted-foreground data-told:text-success shrink-0 tabular-nums"
        data-unset={people ? null : ""}
        data-told={told ? "" : null}
        aria-live={told ? "polite" : "off"}
      >
        {people ?? "?"}
      </output>
    </div>
  );
}
