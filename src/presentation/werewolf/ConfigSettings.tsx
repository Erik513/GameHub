import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Dialog, Icon } from "../components";
import type { NarratorLevel } from "./experiencedFlow";
import { NarratorChoice } from "./GeneralSettings";
import type { WerewolfSounds } from "./werewolfSounds";

interface ConfigSettingsProps {
  readonly narratorLevel?: NarratorLevel | undefined;
  readonly onNarratorLevelChange?: ((level: NarratorLevel) => void) | undefined;
  readonly sounds?: WerewolfSounds | undefined;
  readonly onSoundsChange?: ((sounds: WerewolfSounds) => void) | undefined;
}

/** The blue button with the settings that are not about the roles: the level of the narrator and the sounds. */
export function ConfigSettings({
  narratorLevel,
  onNarratorLevelChange,
  onSoundsChange,
  sounds,
}: ConfigSettingsProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const label = t("werewolfConfig.settings.open");
  const kinds = ["ambience", "roles", "signals"] as const;

  return (
    <>
      <Button
        aria-label={label}
        className="kit-lineup__settings"
        onClick={() => setOpen(true)}
        title={label}
        variant="primary"
      >
        <Icon name="sliders" />
      </Button>
      <Dialog
        closeLabel={t("werewolfConfig.infoClose")}
        onClose={() => setOpen(false)}
        open={open}
        title={t("werewolfConfig.settings.title")}
      >
        <div className="ww-config ww-settings">
          {narratorLevel && onNarratorLevelChange && (
            <NarratorChoice level={narratorLevel} onChange={onNarratorLevelChange} />
          )}
          {sounds && onSoundsChange && (
            <fieldset className="kit-choice-group">
              <legend>{t("werewolfConfig.settings.sounds")}</legend>
              <div className="ww-settings__sounds">
                {kinds.map((kind) => (
                  <label className="kit-choice" key={kind}>
                    <input
                      checked={sounds[kind]}
                      onChange={() => onSoundsChange({ ...sounds, [kind]: !sounds[kind] })}
                      type="checkbox"
                    />
                    <span>{t(`werewolfConfig.settings.${kind}`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      </Dialog>
    </>
  );
}
