import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { TextField, Toast, useNotice } from "../components";
import { ChoiceTile, SetupScreen, SetupSection } from "../game-kit";

interface ImposterGiverProps {
  /** Everyone who is in the line-up; the word giver is one of them. */
  readonly players: readonly string[];
  /** Whether the imposter gets a clue word, so the word giver has to think of one. */
  readonly hint: boolean;
  /** Starts the round without the word giver; false when it cannot be played. */
  readonly onStart: (giver: string, word: string, clue: string) => boolean;
}

/**
 * The extra mode "word giver": the group picks one person who sits out this round and thinks up the word (and the clue
 * word) for the others. Nothing is stored.
 */
export function ImposterGiver({ players, hint, onStart }: ImposterGiverProps) {
  const { t, i18n } = useTranslation();
  const [giver, setGiver] = useState("");
  const [word, setWord] = useState("");
  const [clue, setClue] = useState("");
  const [notice, notify] = useNotice<string>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!giver) notify(t("imposterGame.giver.noGiver"));
    else if (!onStart(giver, word, clue)) {
      notify(t(hint ? "imposterGame.giver.invalidWithClue" : "imposterGame.giver.invalid"));
    }
  }

  return (
    <SetupScreen
      formId="imposter-giver-form"
      label={t("imposterGame.giver.title")}
      messages={
        notice && (
          <Toast key={notice.id} tone="error">
            {notice.value}
          </Toast>
        )
      }
      onSubmit={submit}
      startLabel={t("imposterGame.lineup.start")}
    >
      <SetupSection title={t("imposterGame.giver.title")}>
        <fieldset className="kit-choice-group">
          <legend>{t("imposterGame.giver.who")}</legend>
          {/* The same tiles as the vote of the game: equally wide columns of equally high tiles. */}
          <div className="kit-choice-grid kit-choice-grid--categories">
            {[...players]
              .sort((first, second) => first.localeCompare(second, i18n.language))
              .map((player) => (
                <ChoiceTile
                  checked={giver === player}
                  key={player}
                  onChange={() => setGiver(giver === player ? "" : player)}
                >
                  {player}
                </ChoiceTile>
              ))}
          </div>
        </fieldset>
        <p className="field__message">{t("imposterGame.giver.note")}</p>
        <TextField
          autoComplete="off"
          label={t("imposterGame.cards.word")}
          onChange={(event) => setWord(event.target.value)}
          value={word}
        />
        {hint && (
          <TextField
            autoComplete="off"
            label={t("imposterGame.cards.clue")}
            onChange={(event) => setClue(event.target.value)}
            value={clue}
          />
        )}
      </SetupSection>
    </SetupScreen>
  );
}
