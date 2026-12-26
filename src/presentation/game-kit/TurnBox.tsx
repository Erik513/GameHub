import type { ReactNode } from "react";

interface TurnBoxProps {
  /** At the right: a value that belongs to the turn, for example the points or the time. */
  readonly aside?: ReactNode;
  /** A bar of the game's own at the top, instead of `progress`: the running time. */
  readonly bar?: ReactNode;
  readonly className?: string;
  /** The small line above the name, for example "Your turn". */
  readonly label?: string;
  /** Large, in the middle: usually the player or team whose turn it is. */
  readonly name?: string;
  readonly nameClassName?: string;
  /** `p` where the screen already has its heading, for example on a card. */
  readonly nameElement?: "h2" | "p";
  /** A small line below the name, for example the task of the round. */
  readonly note?: string;
  /** A thin bar at the top that shows how far the game is (the round of all rounds, one step per round). */
  readonly progress?: { readonly max: number; readonly value: number };
  /** At the left: the round, for example "Round 2/3". */
  readonly round?: string;
}

/**
 * The box above a running game, the same in every game and with fixed places: the progress bar on top, below it the
 * round at the left, the turn (label, name, note) in the middle and a value at the right.
 */
export function TurnBox({
  aside,
  bar,
  className,
  label,
  name,
  nameClassName,
  nameElement: Name = "h2",
  note,
  progress,
  round,
}: TurnBoxProps) {
  return (
    <div className={className ? `kit-turn ${className}` : "kit-turn"}>
      {bar}
      {progress && (
        <div
          aria-label={round ?? label ?? name}
          aria-valuemax={progress.max}
          aria-valuemin={0}
          aria-valuenow={progress.value}
          className="kit-progress"
          role="progressbar"
        >
          <span style={{ width: `${Math.min(100, (progress.value / progress.max) * 100)}%` }} />
        </div>
      )}
      <div className="kit-turn__row">
        <span className="kit-turn__round">{round}</span>
        <div className="kit-turn__main">
          {label && <span>{label}</span>}
          {name && <Name className={nameClassName}>{name}</Name>}
          {note && <p className="kit-turn__note">{note}</p>}
        </div>
        <span className="kit-turn__aside">{aside}</span>
      </div>
    </div>
  );
}
