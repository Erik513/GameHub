import { type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { TextField, Toast, useNotice } from "../components";
import { ChoiceTile, SetupScreen, SetupSection } from "../game-kit";

/** What was typed or chosen in the step; the game keeps it while the cards are looked at, so "Back" finds it again. */
export interface GiverDraft {
  readonly giver: string;
  readonly word: string;
  readonly clue: string;
}

interface ImposterGiverProps {
  /** The word and the clue show as dots, so the first player cannot read them after going back. */
  readonly censored?: boolean;
  readonly draft: GiverDraft;
  readonly onDraftChange: (draft: GiverDraft) => void;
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
export function ImposterGiver({
  censored = false,
  draft,
  onDraftChange,
  players,
  hint,
  onStart,
}: ImposterGiverProps) {
  const { t, i18n } = useTranslation();
  const { giver, word, clue } = draft;
  const setGiver = (value: string) => onDraftChange({ ...draft, giver: value });
  const setWord = (value: string) => onDraftChange({ ...draft, word: value });
  const setClue = (value: string) => onDraftChange({ ...draft, clue: value });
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
      startLabel={t("imposterGame.roles.next")}
      startReady={giver !== "" && word.trim() !== "" && (!hint || clue.trim() !== "")}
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
          type={censored ? "password" : "text"}
          value={word}
        />
        {hint && (
          <TextField
            autoComplete="off"
            label={t("imposterGame.cards.clue")}
            onChange={(event) => setClue(event.target.value)}
            type={censored ? "password" : "text"}
            value={clue}
          />
        )}
      </SetupSection>
    </SetupScreen>
  );
}
