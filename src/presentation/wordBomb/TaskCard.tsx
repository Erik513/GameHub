import { useTranslation } from "react-i18next";
import { PlayingCard } from "../game-kit";
import type { WordBombPromptKind, WordBombView } from "../../app/wordBombGame";
import { taskParts } from "./taskParts";

type Prompt = Extract<WordBombView, { status: "running" }>["prompt"];

/** The task as a card like in Taboo: its kind on top, what it asks for large in the middle. */
export function TaskCard({
  prompt,
  beat,
}: {
  readonly prompt: Prompt;
  /** Changes with every tick, so the bomb beats again. */
  readonly beat?: "a" | "b" | undefined;
}) {
  const { t } = useTranslation();
  const { lead, value } = taskParts(prompt.text);
  return (
    <PlayingCard className="wb-card" lang={prompt.language}>
      <p className="wb-card__lead">
        {lead ??
          t(`wordBombGame.kinds.${prompt.kind as WordBombPromptKind}`, { lng: prompt.language })}
      </p>
      <p className="wb-card__value" data-long={value.length > 10 || undefined}>
        {value}
      </p>
      <span aria-hidden="true" className="wb-symbol" data-beat={beat}>
        <span className="wb-bomb">💣</span>
      </span>
    </PlayingCard>
  );
}
