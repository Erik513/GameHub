import { useTranslation } from "react-i18next";
import type { WerewolfState } from "../../business/games/werewolf/stateMachine";
import { Button } from "../components";
import { EndActions, ScoreScreen } from "../game-kit";
import { WinnerList } from "./GuidePlainBox";

interface WerewolfEndScreenProps {
  readonly state: WerewolfState;
  /** Takes the last step back (the game ended by a mistake). */
  readonly onBack: () => void;
  readonly canGoBack: boolean;
  readonly onMainMenu: () => void;
  readonly onPlayAgain: () => void;
}

/**
 * The end of a game of Werewolf on the result page of every game: "End of the game", confetti, the winners (with their
 * side in the heading and a green frame) and the losers with the legend, and the two buttons of every final screen. "Back" (to take
 * the last step back) stands below the results.
 */
export function WerewolfEndScreen({
  state,
  onBack,
  canGoBack,
  onMainMenu,
  onPlayAgain,
}: WerewolfEndScreenProps) {
  const { t } = useTranslation();
  return (
    <ScoreScreen
      actions={<EndActions onMainMenu={onMainMenu} onPlayAgain={onPlayAgain} />}
      ariaLabel={t("werewolfNarrator.bar.finished")}
      celebrate
      eyebrow={t("werewolfNarrator.bar.finished")}
    >
      <WinnerList state={state} />
      {canGoBack && (
        // The game may have ended by a mistake: the last step can be taken back.
        <Button onClick={onBack} variant="secondary">
          {t("werewolfNarrator.guide.back")}
        </Button>
      )}
    </ScoreScreen>
  );
}
