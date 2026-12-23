import { useEffect } from "react";
import { useTranslation } from "react-i18next";

/** How long the scene stays before it goes away on its own. */
export const veilMilliseconds = 5000;

interface PhaseVeilProps {
  readonly time: "day" | "night";
  /** The scene is over: its time has passed, or it was tapped away. */
  readonly onDone: () => void;
}

/** The nightfall or the sunrise as a short scene of its own over the whole screen, for everybody at the table. */
export function PhaseVeil({ time, onDone }: PhaseVeilProps) {
  const { t } = useTranslation();
  useEffect(() => {
    const timer = window.setTimeout(onDone, veilMilliseconds);
    return () => window.clearTimeout(timer);
  }, [onDone]);
  return (
    <button className="kit-veil" data-testid="veil" data-time={time} onClick={onDone} type="button">
      <span aria-hidden="true" className="kit-veil__sign">
        {time === "day" ? "☀️" : "🌙"}
      </span>
      <strong className="kit-veil__title">{t(`kitVeil.${time}.title`)}</strong>
      <span>{t(`kitVeil.${time}.text`)}</span>
      <small>{t("kitVeil.skip")}</small>
    </button>
  );
}
