import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Dialog, Icon } from "../components";
import { EndGameButton } from "./EndGameButton";
import { useFeedback } from "./FeedbackContext";
import { VolumeSlider } from "./VolumeSlider";

/**
 * The one button of the game bar for everything besides the game itself: its window leads to the rules, sets the sound
 * of the running game (the app settings are not reachable then) and ends the game.
 */
export function GameSettingsButton({
  onEnd,
  onRules,
}: {
  readonly onEnd?: (() => void) | undefined;
  readonly onRules?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const { available } = useFeedback();
  const [open, setOpen] = useState(false);
  if (!onRules && !onEnd && !available) return null;
  const label = t("kitSound.window");
  return (
    <>
      <Button aria-label={label} onClick={() => setOpen(true)} title={label} variant="secondary">
        <Icon name="gear" size={20} />
      </Button>
      <Dialog
        closeLabel={t("settings.close")}
        onClose={() => setOpen(false)}
        open={open}
        title={label}
      >
        <div className="settings-fields">
          {onRules && (
            <Button
              onClick={() => {
                setOpen(false);
                onRules();
              }}
              variant="secondary"
            >
              <Icon name="book" />
              {t("kitSetup.rulesButton")}
            </Button>
          )}
          {available && <VolumeSlider />}
          {onEnd && (
            <EndGameButton
              onConfirm={() => {
                setOpen(false);
                onEnd();
              }}
            />
          )}
        </div>
      </Dialog>
    </>
  );
}
