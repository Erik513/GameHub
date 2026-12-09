import { useTranslation } from "react-i18next";
import { Button, Icon } from "../components";
import { CircleLineup } from "../game-kit";
import { imposterPlayerLimits } from "./imposterSettings";

interface ImposterLineupProps {
  readonly playersText: string;
  readonly onChange: (playersText: string) => void;
  readonly onOpenSettings: () => void;
  readonly onOpenCards: () => void;
  readonly onStart: () => boolean;
}

/** The main menu of Imposter. */
export function ImposterLineup({ onOpenCards, ...props }: ImposterLineupProps) {
  const { t } = useTranslation();
  return (
    <CircleLineup
      {...props}
      extraAction={
        <Button
          aria-label={t("imposterGame.lineup.cards")}
          className="kit-lineup__settings"
          onClick={onOpenCards}
          title={t("imposterGame.lineup.cards")}
          variant="secondary"
        >
          <Icon name="cards" />
        </Button>
      }
      formId="imposter-lineup-form"
      limits={imposterPlayerLimits}
      texts={{
        label: t("imposterGame.lineup.label"),
        playersTab: t("imposterGame.lineup.playersTab", imposterPlayerLimits),
        seatsTab: t("imposterGame.lineup.seatsTab"),
        seatsHint: t("imposterGame.lineup.seatsHint"),
        seatsEmpty: t("imposterGame.lineup.seatsEmpty"),
        settings: t("imposterGame.lineup.settings"),
        start: t("imposterGame.lineup.start"),
        tooFew: t("imposterGame.lineup.tooFew", imposterPlayerLimits),
        tooMany: t("imposterGame.lineup.tooMany", imposterPlayerLimits),
        startFailed: t("imposterGame.lineup.startFailed"),
      }}
    />
  );
}
