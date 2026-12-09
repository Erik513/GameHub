import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { SupportedLanguage } from "../../i18n";
import { Button, TextField } from "../components";
import { ChoiceGroup, TabPane } from "../game-kit";
import type { CardDraft } from "./imposterCardDraft";

/** The tab "Add card": the form for a new own card. */
export function ImposterCardForm({
  cardLanguage,
  onAdd,
}: {
  readonly cardLanguage: SupportedLanguage;
  readonly onAdd: (draft: CardDraft) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const formId = useId();
  const [word, setWord] = useState("");
  const [clue, setClue] = useState("");
  const [language, setLanguage] = useState<SupportedLanguage>(cardLanguage);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onAdd({ word, clue, language })) {
      setWord("");
      setClue("");
    }
  }

  return (
    <TabPane
      footer={
        <Button form={formId} type="submit" variant="success">
          {t("imposterGame.cards.add")}
        </Button>
      }
    >
      <form
        aria-label={t("imposterGame.cards.addTab")}
        className="im-cards__form"
        id={formId}
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <TextField
          autoComplete="off"
          label={t("imposterGame.cards.word")}
          onChange={(event) => setWord(event.target.value)}
          value={word}
        />
        <TextField
          autoComplete="off"
          label={t("imposterGame.cards.clue")}
          onChange={(event) => setClue(event.target.value)}
          value={clue}
        />
        <ChoiceGroup
          initial={language}
          legend={t("imposterGame.cards.language")}
          name="cardLanguage"
          onChange={(value) => setLanguage(value === "de" ? "de" : "en")}
          options={[
            { label: t("imposterGame.settings.english"), value: "en" },
            { label: t("imposterGame.settings.german"), value: "de" },
          ]}
          value={language}
        />
      </form>
    </TabPane>
  );
}
