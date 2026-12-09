import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ImposterCardSource, ImposterSettings } from "../../app/imposterGame";
import type { SupportedLanguage } from "../../i18n";
import { Button, Icon } from "../components";
import { ChoiceGroup, SetupScreen, SetupSection } from "../game-kit";

const sources: readonly ImposterCardSource[] = ["standard", "custom", "combined"];

interface ImposterConfigurationProps {
  readonly settings: ImposterSettings;
  readonly onChange: (settings: ImposterSettings) => void;
  /** How many own cards there are in the card language. */
  readonly ownCardCount: number;
  readonly onLanguageChange: (language: SupportedLanguage) => void;
  /** Opens the own cards, like the button in the settings of Taboo. */
  readonly onOpenCards: () => void;
  readonly onDone: () => void;
}

/** The settings of Imposter: the language and the source of the cards, and the clue for the imposter. */
export function ImposterConfiguration({
  settings,
  onChange,
  ownCardCount,
  onLanguageChange,
  onOpenCards,
  onDone,
}: ImposterConfigurationProps) {
  const { t } = useTranslation();
  const source = settings.cardSource ?? "standard";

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
        <Button onClick={onOpenCards} variant="secondary">
          <Icon name="cards" />
          {t("imposterGame.settings.manageCards")}
        </Button>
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
          initial={source}
          legend={t("imposterGame.settings.cards")}
          name="cardSource"
          onChange={(value) =>
            onChange({
              ...settings,
              cardSource: sources.find((item) => item === value) ?? "standard",
            })
          }
          options={sources.map((value) => ({
            label: t(`imposterGame.settings.source.${value}`),
            value,
          }))}
          value={source}
        />
        {source === "custom" && ownCardCount === 0 && (
          <p className="field__message">{t("imposterGame.settings.noOwnCards")}</p>
        )}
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
