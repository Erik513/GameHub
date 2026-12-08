import { useId, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  toggleWordBombKind,
  wordBombPromptKinds,
  type WordBombSettings,
} from "../../business/games/word-bomb/settings";
import type { SupportedLanguage } from "../../i18n";
import { Toast, useNotice } from "../components";
import { ChoiceGroup, HeadingLegend, SetupScreen, SetupSection } from "../game-kit";
import { WordBombPool } from "./WordBombPool";
import { WordBombKindList } from "./WordBombRules";

interface WordBombConfigurationProps {
  readonly settings: WordBombSettings;
  readonly onChange: (settings: WordBombSettings) => void;
  readonly onLanguageChange: (language: SupportedLanguage) => void;
  readonly onDone: () => void;
  /** The ids of the played tasks. */
  readonly used: readonly string[];
  /** Forgets the played tasks of the card language. */
  readonly onForget: () => void;
}

/** The settings of the word bomb: the language of the cards and the types of the tasks. */
export function WordBombConfiguration({
  settings,
  onChange,
  onLanguageChange,
  onDone,
  used,
  onForget,
}: WordBombConfigurationProps) {
  const { t } = useTranslation();
  const [notice, notify] = useNotice<string>();
  const kindsId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onDone();
  }

  return (
    <SetupScreen
      formId="word-bomb-settings-form"
      label={t("wordBombGame.settings.label")}
      messages={
        notice && (
          <Toast key={notice.id} tone="error">
            {notice.value}
          </Toast>
        )
      }
      onSubmit={submit}
      startLabel={t("wordBombGame.settings.done")}
    >
      <SetupSection title={t("wordBombGame.settings.label")}>
        <ChoiceGroup
          initial={settings.language}
          legend={t("wordBombGame.settings.language")}
          name="cardLanguage"
          onChange={(value) => onLanguageChange(value === "de" ? "de" : "en")}
          options={[
            { label: t("wordBombGame.settings.english"), value: "en" },
            { label: t("wordBombGame.settings.german"), value: "de" },
          ]}
          value={settings.language}
        />
        {/* Several types can be chosen at once: equally sized tiles, each with an example. */}
        <fieldset aria-labelledby={kindsId} className="kit-choice-group">
          <HeadingLegend
            id={kindsId}
            info={{
              closeLabel: t("wordBombGame.settings.close"),
              label: t("wordBombGame.settings.kindsInfoLabel"),
              text: <WordBombKindList />,
              title: t("wordBombGame.settings.kinds"),
            }}
            legend={t("wordBombGame.settings.kinds")}
          />
          <div className="kit-choice-grid kit-choice-grid--categories">
            {wordBombPromptKinds.map((kind) => (
              <label className="kit-choice" key={kind}>
                <input
                  checked={settings.kinds.includes(kind)}
                  onChange={() => {
                    const next = toggleWordBombKind(settings, kind);
                    if (next === settings) notify(t("wordBombGame.settings.lastKind"));
                    else onChange(next);
                  }}
                  type="checkbox"
                />
                <span>
                  {t(`wordBombGame.kinds.${kind}`)}
                  <small>{t(`wordBombGame.examples.${kind}`)}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <WordBombPool language={settings.language} onForget={onForget} used={used} />
      </SetupSection>
    </SetupScreen>
  );
}
