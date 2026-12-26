import { useTranslation } from "react-i18next";
import { ConfirmButton } from "../components";
import { fadeToMenu } from "./fadeToMenu";

interface EndGameButtonProps {
  readonly onConfirm: () => void;
  readonly className?: string;
}

/**
 * The button that ends a running game, the same in every game: red from the start, the first tap only asks, a second tap
 * within a few seconds ends the game. While it asks it keeps its size and content, so nothing around it moves or is
 * covered; it only turns solid red and pulses. No window; screen readers hear "Tap again to end". It leads back to the
 * main menu of the game.
 */
export function EndGameButton({ onConfirm, className }: EndGameButtonProps) {
  const { t } = useTranslation();
  return (
    <ConfirmButton
      armedLabel={t("navigation.exitGameConfirm")}
      {...(className === undefined ? {} : { className })}
      idleLabel={t("navigation.exitGame")}
      idleVariant="danger"
      onConfirm={() => fadeToMenu(onConfirm)}
    >
      {t("navigation.exitGame")}
    </ConfirmButton>
  );
}
