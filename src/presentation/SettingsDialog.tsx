import { useTranslation } from "react-i18next";
import type { SupportedLanguage } from "../i18n";
import { Dialog } from "./components";
import { ChoiceGroup, soundLevels, useFeedback } from "./game-kit";
import { InstallGuide } from "./install/InstallGuide";

interface SettingsDialogProps {
  onClose: () => void;
  onLanguageChange: (language: SupportedLanguage) => void;
  open: boolean;
}

const toLanguage = (value: string): SupportedLanguage => (value === "de" ? "de" : "en");

export function SettingsDialog({ onClose, onLanguageChange, open }: SettingsDialogProps) {
  const { t, i18n } = useTranslation();
  const feedback = useFeedback();
  const selectedLanguage: SupportedLanguage = i18n.resolvedLanguage === "de" ? "de" : "en";
  // English is the default language of the app, so it comes first.
  const languageOptions = [
    { value: "en", label: t("language.options.en") },
    { value: "de", label: t("language.options.de") },
  ];

  async function handleLanguageChange(language: SupportedLanguage) {
    await i18n.changeLanguage(language);
    onLanguageChange(language);
  }

  return (
    <Dialog
      closeLabel={t("settings.close")}
      description={t("settings.description")}
      onClose={onClose}
      open={open}
      title={t("settings.title")}
    >
      <div className="settings-fields">
        <ChoiceGroup
          initial={selectedLanguage}
          legend={t("language.uiLabel")}
          name="uiLanguage"
          onChange={(language) => void handleLanguageChange(toLanguage(language))}
          options={languageOptions}
          value={selectedLanguage}
        />
        {feedback.available && (
          <ChoiceGroup
            initial={feedback.level}
            legend={t("kitSound.level")}
            name="soundLevel"
            onChange={(value) => {
              const level = soundLevels.find((entry) => entry === value) ?? "normal";
              feedback.setLevel(level);
              // A sample of the new volume.
              feedback.play("correct");
            }}
            options={soundLevels.map((level) => ({
              value: level,
              label: t(`kitSound.levels.${level}`),
            }))}
            value={feedback.level}
          />
        )}
        {feedback.canVibrate && (
          <ChoiceGroup
            initial={feedback.vibration ? "on" : "off"}
            legend={t("kitSound.vibration")}
            name="vibration"
            onChange={(value) => feedback.setVibration(value === "on")}
            options={[
              { value: "on", label: t("kitSound.on") },
              { value: "off", label: t("kitSound.off") },
            ]}
            value={feedback.vibration ? "on" : "off"}
          />
        )}
        <InstallGuide />
      </div>
    </Dialog>
  );
}
