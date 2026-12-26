import { useLayoutEffect, useRef, type ReactNode } from "react";
import { flushSync } from "react-dom";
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

/** How long the card takes to stand on edge, and again to lie flat. */
const halfTurnMs = 220;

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
  const turning = useRef(false);
  // What the card shows right now, so a turn that was overtaken (next player, app in the background) changes nothing.
  const current = useRef({ label, shown });
  useLayoutEffect(() => {
    current.current = { label, shown };
  }, [label, shown]);

  /**
   * Turns the card like a real one: the old side until it stands on edge, then the new side. Everything on the card
   * (also what a game puts next to the face) turns with it. Without animations (or with reduced motion) the sides
   * change at once.
   */
  function turn(card: HTMLElement, toggle: () => void) {
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (still || typeof card.animate !== "function") {
      toggle();
      return;
    }
    turning.current = true;
    const side = shown ? 1 : -1;
    // The near edge of a turning card looks larger. It shrinks just as much, so it never leaves its place and passes
    // neither over the bar above nor under the buttons below.
    const depth = Math.max(card.offsetWidth, 1) * 4;
    const nearness = card.offsetWidth / 2 / depth;
    const at = (degrees: number) => {
      const scale = 1 / (1 + nearness * Math.abs(Math.sin((degrees * Math.PI) / 180)));
      return { transform: `perspective(${depth}px) rotateY(${degrees}deg) scale(${scale})` };
    };
    const timing = { duration: halfTurnMs };
    const away = card.animate([at(0), at(side * 45), at(side * 90)], {
      ...timing,
      easing: "ease-in",
      fill: "forwards",
    });
    void away.finished.then(() => {
      const now = current.current;
      if (now.label === label && now.shown === shown) flushSync(toggle);
      card.animate([at(-side * 90), at(-side * 45), at(0)], { ...timing, easing: "ease-out" });
      away.cancel();
      turning.current = false;
    });
  }
  return (
    <div className="kit-card-room">
      <section
        aria-label={label}
        className={`${base} kit-playing-card`}
        data-seen={seen || undefined}
        data-shown={shown}
      >
        <button
          aria-pressed={shown}
          className={`${base}__face`}
          data-art={art?.side}
          {...(art ? { style: { backgroundImage: `url("${art.image}")` } } : {})}
          onClick={(event) => {
            if (!onToggle || turning.current) return;
            // The same sound for every card: the table must not hear what it shows.
            play("flip");
            turn(event.currentTarget.parentElement ?? event.currentTarget, onToggle);
          }}
          type="button"
        >
          <span className={`${base}__body`}>{children}</span>
          {tapLabel && <small className={`${base}__tap`}>{tapLabel}</small>}
        </button>
        {after}
      </section>
    </div>
  );
}
