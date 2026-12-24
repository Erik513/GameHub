import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Dialog, Icon } from "../components";
import { ChoiceGroup } from "./ChoiceGroup";
import { useFeedback } from "./FeedbackContext";
import { VolumeSlider } from "./VolumeSlider";

/**
 * The one button of the game bar for everything besides the game itself: its window leads to the rules and sets the
 * sound of the running game, where the app settings are not reachable.
 */
export function GameSettingsButton({ onRules }: { readonly onRules?: (() => void) | undefined }) {
  const { t } = useTranslation();
  const { available, muted, toggleMute } = useFeedback();
  const [open, setOpen] = useState(false);
  if (!onRules && !available) return null;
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
          {available && (
            <>
              <ChoiceGroup
                initial={muted ? "off" : "on"}
                legend={t("kitSound.sound")}
                name="gameSound"
                onChange={(value) => {
                  if ((value === "off") !== muted) toggleMute();
                }}
                options={[
                  { value: "on", label: t("kitSound.on") },
                  { value: "off", label: t("kitSound.off") },
                ]}
                value={muted ? "off" : "on"}
              />
              <VolumeSlider />
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
