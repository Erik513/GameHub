import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

/**
 * How long a scene stays before it goes away on its own. The night is longer, so that not one thing follows the other
 * at once; longest when a sentence has to be read aloud in it.
 */
const veilMilliseconds = { day: 6500, night: 9000, rest: 4000, announced: 12000 };

interface PhaseVeilProps {
  /** `rest` is the short pause in the night between two roles. */
  readonly time: "day" | "night" | "rest";
  /** A sentence the narrator reads aloud, in place of the usual text; the scene then stays longer. */
  readonly announcement?: string | undefined;
  /** The game's own symbol of the rest. */
  readonly restSign?: ReactNode;
  /** The scene is over: its time has passed, or it was tapped away. */
  readonly onDone: () => void;
}

/**
 * The nightfall or the sunrise as a short scene of its own over the whole screen, for everybody at the table. The rest
 * between two roles is deliberately quiet: the background of the app, the symbol and one line, below the bar of the game.
 */
export function PhaseVeil({ time, announcement, restSign, onDone }: PhaseVeilProps) {
  const { t } = useTranslation();
  const milliseconds = announcement ? veilMilliseconds.announced : veilMilliseconds[time];
  useEffect(() => {
    const timer = window.setTimeout(onDone, milliseconds);
    return () => window.clearTimeout(timer);
  }, [milliseconds, onDone]);
  if (time === "rest")
    return (
      <button
        className="kit-rest"
        data-testid="veil"
        data-time={time}
        onClick={onDone}
        style={{ animationDuration: `${milliseconds}ms` }}
        type="button"
      >
        {restSign}
        <span>{t("kitVeil.rest")}</span>
      </button>
    );
  return (
    <button
      className="kit-veil"
      data-testid="veil"
      data-time={time}
      onClick={onDone}
      style={{ animationDuration: `${milliseconds}ms` }}
      type="button"
    >
      <span aria-hidden="true" className="kit-veil__sign">
        {time === "day" ? "☀️" : "🌙"}
      </span>
      <strong className="kit-veil__title">{t(`kitVeil.${time}.title`)}</strong>
      <span>{announcement ?? t(`kitVeil.${time}.text`)}</span>
      <small>{t("kitVeil.skip")}</small>
    </button>
  );
}
