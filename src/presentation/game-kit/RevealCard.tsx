import type { ReactNode } from "react";
import { useFeedback } from "./FeedbackContext";

interface RevealCardProps {
  /** Accessible name of the card, usually the player who looks at it. */
  readonly label: string;
  readonly shown: boolean;
  /** A tap on the card; without it the card stays as it is. */
  readonly onToggle?: (() => void) | undefined;
  /** What the card shows, covered or open. */
  readonly children: ReactNode;
  /** The line at the bottom that says what a tap does. */
  readonly tapLabel?: string | undefined;
  /** Something next to the card, for example a counter or an info button. */
  readonly after?: ReactNode;
  /** The picture of the card, if it has one; "front" or "back" for the styles. */
  readonly art?: { readonly image: string; readonly side: "front" | "back" } | undefined;
  /** The prefix of the class names, so a game can give its cards their own look. */
  readonly base?: string;
  /** The player has looked once. */
  readonly seen?: boolean;
}

/**
 * A secret card: a tap shows it and a second tap covers it again, so the device can be passed on. Whether it is shown
 * is decided by the game, which also covers it when the app goes to the background.
 */
export function RevealCard({
  label,
  shown,
  onToggle,
  children,
  tapLabel,
  after,
  art,
  base = "kit-reveal",
  seen = false,
}: RevealCardProps) {
  const { play } = useFeedback();
  return (
    <section aria-label={label} className={base} data-seen={seen || undefined} data-shown={shown}>
      <button
        aria-pressed={shown}
        className={`${base}__face`}
        data-art={art?.side}
        {...(art ? { style: { backgroundImage: `url("${art.image}")` } } : {})}
        onClick={() => {
          if (!onToggle) return;
          // The same sound for every card: the table must not hear what it shows.
          play("flip");
          onToggle();
        }}
        type="button"
      >
        <span className={`${base}__body`}>{children}</span>
        {tapLabel && <small className={`${base}__tap`}>{tapLabel}</small>}
      </button>
      {after}
    </section>
  );
}
