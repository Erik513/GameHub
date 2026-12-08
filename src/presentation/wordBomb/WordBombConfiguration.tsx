import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  toggleWordBombKind,
  wordBombPromptKinds,
  type WordBombSettings,
} from "../../business/games/word-bomb/settings";
import type { SupportedLanguage } from "../../i18n";
import { Toast, useNotice } from "../components";
import { ChoiceGroup, SetupScreen, SetupSection } from "../game-kit";

interface WordBombConfigurationProps {
  readonly settings: WordBombSettings;
  readonly onChange: (settings: WordBombSettings) => void;
  readonly onLanguageChange: (language: SupportedLanguage) => void;
  readonly onDone: () => void;
}

/** The settings of the word bomb: how the phone is used, the language of the cards and the types of the tasks. */
export function WordBombConfiguration({
  settings,
  onChange,
  onLanguageChange,
  onDone,
}: WordBombConfigurationProps) {
  const { t } = useTranslation();
  const [notice, notify] = useNotice<string>();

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
          initial={settings.phoneMode}
          legend={t("wordBombGame.settings.phone")}
          name="phoneMode"
          onChange={(value) =>
            onChange({
              ...settings,
              phoneMode: value === "centerPhone" ? "centerPhone" : "passPhone",
            })
          }
          options={[
            { label: t("wordBombGame.settings.passPhone"), value: "passPhone" },
            { label: t("wordBombGame.settings.centerPhone"), value: "centerPhone" },
          ]}
          value={settings.phoneMode}
        />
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
        {/* Several types can be chosen at once: separate buttons, not one joined bar. */}
        <fieldset className="wb-kinds">
          <legend>{t("wordBombGame.settings.kinds")}</legend>
          {wordBombPromptKinds.map((kind) => (
            <button
              aria-pressed={settings.kinds.includes(kind)}
              className="wb-kind"
              key={kind}
              onClick={() => {
                const next = toggleWordBombKind(settings, kind);
                if (next === settings) notify(t("wordBombGame.settings.lastKind"));
                else onChange(next);
              }}
              type="button"
            >
              {t(`wordBombGame.kinds.${kind}`)}
            </button>
          ))}
        </fieldset>
      </SetupSection>
    </SetupScreen>
  );
}
