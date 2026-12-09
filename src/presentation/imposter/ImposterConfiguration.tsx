import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ImposterCardSource, ImposterMode, ImposterSettings } from "../../app/imposterGame";
import type { SupportedLanguage } from "../../i18n";
import { Button, Icon } from "../components";
import { ChoiceGroup, SetupScreen, SetupSection } from "../game-kit";
import { imposterGiverMinimum } from "./imposterSettings";

const sources: readonly ImposterCardSource[] = ["standard", "custom", "combined"];

interface ImposterConfigurationProps {
  readonly settings: ImposterSettings;
  readonly onChange: (settings: ImposterSettings) => void;
  /** How many own cards there are in the card language. */
  readonly ownCardCount: number;
  /** How many players are in the line-up; the word giver mode needs one more than the game. */
  readonly playerCount: number;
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
  playerCount,
  onLanguageChange,
  onOpenCards,
  onDone,
}: ImposterConfigurationProps) {
  const { t } = useTranslation();
  const source = settings.cardSource ?? "standard";
  const giverPossible = playerCount >= imposterGiverMinimum;
  const mode: ImposterMode = giverPossible ? (settings.mode ?? "normal") : "normal";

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
          initial={mode}
          legend={t("imposterGame.settings.mode")}
          name="mode"
          onChange={(value) =>
            onChange({ ...settings, mode: value === "giver" ? "giver" : "normal" })
          }
          options={[
            { label: t("imposterGame.settings.modes.normal"), value: "normal" },
            {
              disabled: !giverPossible,
              info: {
                closeLabel: t("settings.close"),
                label: t("imposterGame.settings.giverInfoLabel"),
                text: t("imposterGame.settings.giverInfo"),
                title: t("imposterGame.settings.modes.giver"),
                // Like the roles of Werewolf: a box next to the name tells from how many players it can be chosen.
                titleExtra: (
                  <span className="im-available" data-state={giverPossible ? "ok" : "locked"}>
                    {t("imposterGame.settings.availableFrom", { count: imposterGiverMinimum })}
                  </span>
                ),
              },
              label: t("imposterGame.settings.modes.giver"),
              value: "giver",
            },
          ]}
          value={mode}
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
