import { useCueOnShow } from "./FeedbackContext";
import { TurnBox } from "./TurnBox";

interface TimerHudProps {
  /**
   * How full the bar is, from 0 to 1. A countdown shows the time that is left (the bar shrinks), a
   * task like "solve three cards as fast as possible" shows its progress (the bar fills up).
   */
  readonly fraction: number;
  /** At the left of the box: the round or the card number. */
  readonly meta?: string;
  /** Remaining time in seconds; the display turns amber at 20 and red at 10 seconds. */
  readonly remainingSeconds: number;
  /** The time as shown, for example "42" or "12.3". */
  readonly time: string;
  /** Accessible name of the timer. */
  readonly timerLabel: string;
  /** Name of the team or player whose turn it is. */
  readonly title: string;
}

/** The `TurnBox` of a turn against the clock: the bar on top, below it the round (meta) at the left, the name in the middle and the time at the right. */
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
  // A turn begins when its clock appears.
  useCueOnShow("turn");

  return (
    <TurnBox
      aside={
        <span
          // A new element for each of the last seconds, so it pulses again.
          key={remainingSeconds <= 5 ? remainingSeconds : "clock"}
          data-ending={remainingSeconds <= 5 || undefined}
          aria-label={timerLabel}
          data-low={low}
          data-warn={warn}
          role="timer"
        >
          {time}
        </span>
      }
      bar={
        <div className="kit-hud__bar" aria-hidden="true" data-low={low} data-warn={warn}>
          <span style={{ transform: `scaleX(${Math.max(0, fraction)})` }} />
        </div>
      }
      className="kit-hud kit-hud-wrap"
      name={title}
      nameClassName="kit-hud__title"
      nameElement="p"
      {...(meta ? { round: meta } : {})}
    />
  );
}
