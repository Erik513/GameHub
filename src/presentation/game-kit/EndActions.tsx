import { useTranslation } from "react-i18next";
import { Button } from "../components";
import { ActionRow } from "./ActionRow";
import { fadeToMenu } from "./fadeToMenu";

interface EndActionsProps {
  /** Back to the main menu of the game, where the line-up and the settings can be changed. */
  readonly onMainMenu: () => void;
  /** Starts a new game at once, with the same players and settings. */
  readonly onPlayAgain: () => void;
}

/** The two buttons at the bottom of the final screen, the same in every game. */
export function EndActions({ onMainMenu, onPlayAgain }: EndActionsProps) {
  const { t } = useTranslation();
  return (
    <ActionRow>
      <Button onClick={() => fadeToMenu(onMainMenu)} variant="secondary">
        {t("kitEnd.mainMenu")}
      </Button>
      <Button onClick={() => onPlayAgain()} variant="success">
        {t("kitEnd.playAgain")}
      </Button>
    </ActionRow>
  );
}
