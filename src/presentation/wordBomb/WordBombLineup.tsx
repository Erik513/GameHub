import { useTranslation } from "react-i18next";
import { CircleLineup } from "../game-kit";
import { wordBombPlayerLimits } from "../../business/games/word-bomb/settings";

interface WordBombLineupProps {
  readonly playersText: string;
  readonly onChange: (playersText: string) => void;
  readonly onOpenSettings: () => void;
  readonly onStart: () => boolean;
}

/** The main menu of the word bomb. */
export function WordBombLineup(props: WordBombLineupProps) {
  const { t } = useTranslation();
  return (
    <CircleLineup
      {...props}
      formId="word-bomb-lineup-form"
      limits={wordBombPlayerLimits}
      texts={{
        label: t("wordBombGame.lineup.label"),
        playersTab: t("wordBombGame.lineup.playersTab", wordBombPlayerLimits),
        seatsTab: t("wordBombGame.lineup.seatsTab"),
        seatsHint: t("wordBombGame.lineup.seatsHint"),
        seatsEmpty: t("wordBombGame.lineup.seatsEmpty"),
        settings: t("wordBombGame.lineup.settings"),
        start: t("wordBombGame.lineup.start"),
        tooFew: t("wordBombGame.lineup.tooFew", wordBombPlayerLimits),
        tooMany: t("wordBombGame.lineup.tooMany", wordBombPlayerLimits),
        startFailed: t("wordBombGame.lineup.startFailed"),
      }}
    />
  );
}
