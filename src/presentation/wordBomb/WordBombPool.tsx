import { useTranslation } from "react-i18next";
import { wordBombPromptKinds, wordBombPromptsFor } from "../../app/wordBombGame";
import type { SupportedLanguage } from "../../i18n";
import { PlayedPool } from "../game-kit";

interface WordBombPoolProps {
  readonly language: SupportedLanguage;
  readonly used: readonly string[];
  readonly onForget: () => void;
}

/** The pool of tasks of the card language, one group for every type of task. */
export function WordBombPool({ language, used, onForget }: WordBombPoolProps) {
  const { t } = useTranslation();
  const prompts = wordBombPromptsFor(language);
  const played = new Set(used);

  return (
    <PlayedPool
      groups={wordBombPromptKinds.map((kind) => ({
        id: kind,
        title: t(`wordBombGame.kinds.${kind}`),
        entries: prompts
          .filter((prompt) => prompt.kind === kind)
          .map(({ id, text }) => ({ id, text, played: played.has(id) })),
      }))}
      labels={{
        summary: (open, total) => t("wordBombGame.pool.open", { open, total }),
        show: t("wordBombGame.pool.show"),
        title: t("wordBombGame.pool.title"),
        legend: t("wordBombGame.pool.legend"),
        resetDone: t("wordBombGame.pool.resetDone"),
      }}
      onForget={onForget}
    />
  );
}
