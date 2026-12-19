import type { ReactNode } from "react";

interface TimerHudProps {
  /**
   * How full the bar is, from 0 to 1. A countdown shows the time that is left (the bar shrinks), a
   * task like "solve three cards as fast as possible" shows its progress (the bar fills up).
   */
  readonly fraction: number;
  /** At the left of the box: the round or the card number. */
  readonly meta?: ReactNode;
  /** Remaining time in seconds; the display turns amber at 20 and red at 10 seconds. */
  readonly remainingSeconds: number;
  /** The time as shown, for example "42" or "12.3". */
  readonly time: string;
  /** Accessible name of the timer. */
  readonly timerLabel: string;
  /** Name of the team or player whose turn it is. */
  readonly title: string;
}

/** The box of every running game (like `TurnBox`): the bar on top, below it the round (meta) at the left, the name in the middle and the time at the right. */
export function TimerHud({
  fraction,
  meta,
  remainingSeconds,
  time,
  timerLabel,
  title,
}: TimerHudProps) {
  const low = remainingSeconds <= 10;
  const warn = remainingSeconds > 10 && remainingSeconds <= 20;

  return (
    <div className="kit-hud-wrap kit-turn">
      <div className="kit-hud__bar" aria-hidden="true" data-low={low} data-warn={warn}>
        <span style={{ transform: `scaleX(${Math.max(0, fraction)})` }} />
      </div>
      <div className="kit-turn__row kit-hud">
        <span className="kit-turn__round">{meta}</span>
        <div className="kit-turn__main">
          <p className="kit-hud__title">{title}</p>
        </div>
        <p
          aria-label={timerLabel}
          className="kit-turn__aside"
          data-low={low}
          data-warn={warn}
          role="timer"
        >
          {time}
        </p>
      </div>
    </div>
  );
}
