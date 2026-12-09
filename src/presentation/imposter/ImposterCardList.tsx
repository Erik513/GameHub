import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CustomImposterCard } from "../../business/games/imposter/customCards";
import { Button, ConfirmButton, Icon, TextField } from "../components";
import { ActionRow } from "../game-kit";
import type { CardDraft } from "./imposterCardDraft";

/** The own cards as compact rows like the card list of Taboo; a card that is edited stands alone on the screen. */
export function ImposterCardList({
  cards,
  editing,
  onEdit,
  onRemove,
  onSave,
}: {
  readonly cards: readonly CustomImposterCard[];
  readonly editing: number | undefined;
  readonly onEdit: (id: number | undefined) => void;
  readonly onRemove: (id: number) => void;
  readonly onSave: (id: number, draft: CardDraft) => Promise<void>;
}) {
  const { t } = useTranslation();
  if (cards.length === 0) return <p className="kit-pane__empty">{t("imposterGame.cards.empty")}</p>;
  // While a card is edited it is the only thing on the screen, like in Taboo.
  const editedCard = cards.find((card) => card.id === editing);
  if (editedCard) {
    return (
      <div className="im-cards__single">
        <EditRow
          card={editedCard}
          onCancel={() => onEdit(undefined)}
          onRemove={onRemove}
          onSave={onSave}
        />
      </div>
    );
  }
  return (
    <ul className="im-cards">
      {cards.map((card) => (
        <li key={card.id}>
          <div className="im-card-row">
            <strong className="im-card-row__word" lang={card.language}>
              {card.word}
            </strong>
            <span className="im-card-row__clue" lang={card.language}>
              {card.clue}
            </span>
            <Button
              aria-label={`${t("imposterGame.cards.edit")}: ${card.word}`}
              className="icon-button--small im-card-row__edit"
              onClick={() => onEdit(card.id)}
              title={t("imposterGame.cards.edit")}
              variant="secondary"
            >
              <Icon name="pencil" />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function EditRow({
  card,
  onCancel,
  onRemove,
  onSave,
}: {
  readonly card: CustomImposterCard;
  readonly onCancel: () => void;
  readonly onRemove: (id: number) => void;
  readonly onSave: (id: number, draft: CardDraft) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [word, setWord] = useState(card.word);
  const [clue, setClue] = useState(card.clue);
  return (
    <form
      aria-label={`${t("imposterGame.cards.edit")}: ${card.word}`}
      className="im-cards__edit"
      onSubmit={(event) => {
        event.preventDefault();
        void onSave(card.id, { word, clue, language: card.language });
      }}
    >
      <TextField
        label={t("imposterGame.cards.word")}
        onChange={(e) => setWord(e.target.value)}
        value={word}
      />
      <TextField
        label={t("imposterGame.cards.clue")}
        onChange={(e) => setClue(e.target.value)}
        value={clue}
      />
      <ActionRow>
        <Button
          aria-label={t("imposterGame.cards.save")}
          className="icon-button--small"
          title={t("imposterGame.cards.save")}
          type="submit"
          variant="success"
        >
          <Icon name="check" />
        </Button>
        <ConfirmButton
          armedContent={<Icon name="trash" />}
          armedLabel={`${t("imposterGame.cards.removeAsk")}: ${card.word}`}
          className="icon-button--small"
          idleLabel={`${t("imposterGame.cards.remove")}: ${card.word}`}
          idleVariant="danger"
          onConfirm={() => onRemove(card.id)}
        >
          <Icon name="trash" />
        </ConfirmButton>
        <Button onClick={onCancel} variant="danger">
          {t("imposterGame.cards.cancel")}
        </Button>
      </ActionRow>
    </form>
  );
}
