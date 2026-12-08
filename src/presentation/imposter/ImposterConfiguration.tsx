import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ImposterSettings } from "../../app/imposterGame";
import type { SupportedLanguage } from "../../i18n";
import { ChoiceGroup, SetupScreen, SetupSection } from "../game-kit";

interface ImposterConfigurationProps {
  readonly settings: ImposterSettings;
  readonly onChange: (settings: ImposterSettings) => void;
  readonly onLanguageChange: (language: SupportedLanguage) => void;
  readonly onDone: () => void;
}

/** The settings of Imposter: the language of the cards, how to vote and the clue for the imposter. */
export function ImposterConfiguration({
  settings,
  onChange,
  onLanguageChange,
  onDone,
}: ImposterConfigurationProps) {
  const { t } = useTranslation();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onDone();
  }

  return (
    <SetupScreen
      formId="imposter-settings-form"
      label={t("imposterGame.settings.label")}
      onSubmit={submit}
      startLabel={t("imposterGame.settings.done")}
    >
      <SetupSection title={t("imposterGame.settings.label")}>
        <ChoiceGroup
          initial={settings.language}
          legend={t("imposterGame.settings.language")}
          name="cardLanguage"
          onChange={(value) => onLanguageChange(value === "de" ? "de" : "en")}
          options={[
            { label: t("imposterGame.settings.english"), value: "en" },
            { label: t("imposterGame.settings.german"), value: "de" },
          ]}
          value={settings.language}
        />
        <ChoiceGroup
          initial={settings.mode}
          legend={t("imposterGame.settings.vote")}
          name="voteMode"
          onChange={(value) =>
            onChange({ ...settings, mode: value === "secret" ? "secret" : "table" })
          }
          options={[
            { label: t("imposterGame.settings.table"), value: "table" },
            { label: t("imposterGame.settings.secret"), value: "secret" },
          ]}
          value={settings.mode}
        />
        <ChoiceGroup
          initial={settings.hint ? "on" : "off"}
          legend={t("imposterGame.settings.clue")}
          name="clue"
          onChange={(value) => onChange({ ...settings, hint: value === "on" })}
          options={[
            { label: t("imposterGame.settings.off"), value: "off" },
            { label: t("imposterGame.settings.on"), value: "on" },
          ]}
          value={settings.hint ? "on" : "off"}
        />
      </SetupSection>
    </SetupScreen>
  );
}
