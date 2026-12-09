import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  parseImposterCardFile,
  serializeImposterCards,
} from "../../business/games/imposter/cardExchange";
import type {
  CustomImposterCard,
  ImposterCardDraft,
} from "../../business/games/imposter/customCards";
import type { SupportedLanguage } from "../../i18n";
import { Button, ConfirmButton, Icon, TextField, Toast, useNotice } from "../components";
import { ActionRow, ChoiceGroup, ManageScreen, TabPane } from "../game-kit";
import type { ImposterCardResult } from "./useImposterCards";

interface Draft {
  readonly word: string;
  readonly clue: string;
  readonly language: SupportedLanguage;
}
type Done = "added" | "saved" | "deleted";
type Feedback =
  | Exclude<ImposterCardResult, "ok">
  | Done
  | "exported"
  | "exportEmpty"
  | "importInvalid"
  | { readonly imported: number };

interface ImposterCardsProps {
  readonly cards: readonly CustomImposterCard[];
  readonly cardLanguage: SupportedLanguage;
  readonly onAdd: (draft: Draft) => Promise<ImposterCardResult>;
  readonly onAddAll: (drafts: readonly ImposterCardDraft[]) => Promise<number | "storage">;
  readonly onUpdate: (id: number, draft: Draft) => Promise<ImposterCardResult>;
  readonly onRemove: (id: number) => Promise<ImposterCardResult>;
}

/** The own cards of Imposter: the list of the cards in the card language, and a form for a new card. */
export function ImposterCards({
  cards,
  cardLanguage,
  onAdd,
  onAddAll,
  onUpdate,
  onRemove,
}: ImposterCardsProps) {
  const { t } = useTranslation();
  const [notice, notify] = useNotice<Feedback>();
  const [editing, setEditing] = useState<number>();
  const fileInput = useRef<HTMLInputElement>(null);

  async function importFile(file: File) {
    let incoming: readonly ImposterCardDraft[];
    try {
      incoming = parseImposterCardFile(await file.text());
    } catch {
      notify("importInvalid");
      return;
    }
    const result = await onAddAll(incoming);
    notify(result === "storage" ? result : { imported: result });
  }

  function exportCards() {
    if (cards.length === 0) {
      notify("exportEmpty");
      return;
    }
    const urlApi = URL;
    const url = urlApi.createObjectURL(
      new Blob([serializeImposterCards(cards)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "gamehub-imposter-cards.json";
    link.click();
    setTimeout(() => urlApi.revokeObjectURL(url), 1000);
    notify("exported");
  }

  async function run(action: Promise<ImposterCardResult>, done: Done): Promise<boolean> {
    const result = await action;
    notify(result === "ok" ? done : result);
    return result === "ok";
  }

  return (
    <ManageScreen
      messages={
        <>
          <input
            accept=".json,application/json"
            aria-label={t("imposterGame.cards.import")}
            className="visually-hidden"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void importFile(file);
            }}
            ref={fileInput}
            tabIndex={-1}
            type="file"
          />
          {notice && (
            <Toast
              key={notice.id}
              tone={
                typeof notice.value === "object" ||
                ["added", "saved", "deleted", "exported"].includes(notice.value)
                  ? "success"
                  : "error"
              }
            >
              {typeof notice.value === "object"
                ? t("imposterGame.cards.imported", { count: notice.value.imported })
                : t(`imposterGame.cards.${notice.value}`)}
            </Toast>
          )}
        </>
      }
      tabs={[
        {
          content: (
            <TabPane
              footer={
                <ActionRow>
                  <Button onClick={() => fileInput.current?.click()} variant="secondary">
                    <Icon name="upload" />
                    {t("imposterGame.cards.import")}
                  </Button>
                  <Button onClick={exportCards} variant="secondary">
                    <Icon name="download" />
                    {t("imposterGame.cards.export")}
                  </Button>
                </ActionRow>
              }
            >
              <CardList
                cards={cards.filter((card) => card.language === cardLanguage)}
                editing={editing}
                onEdit={setEditing}
                onRemove={(id) => void run(onRemove(id), "deleted")}
                onSave={async (id, draft) => {
                  const saved = await run(onUpdate(id, draft), "saved");
                  if (saved) setEditing(undefined);
                }}
              />
            </TabPane>
          ),
          id: "cards",
          label: t("imposterGame.cards.listTab"),
        },
        {
          content: (
            <CardForm cardLanguage={cardLanguage} onAdd={(draft) => run(onAdd(draft), "added")} />
          ),
          id: "add",
          label: t("imposterGame.cards.addTab"),
        },
      ]}
      tabsLabel={t("imposterGame.cards.title")}
      title={t("imposterGame.cards.title")}
    />
  );
}

function CardList({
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
  readonly onSave: (id: number, draft: Draft) => Promise<void>;
}) {
  const { t } = useTranslation();
  if (cards.length === 0) return <p className="im-cards__empty">{t("imposterGame.cards.empty")}</p>;
  return (
    <ul className="im-cards">
      {cards.map((card) =>
        editing === card.id ? (
          <li key={card.id}>
            <EditRow card={card} onCancel={() => onEdit(undefined)} onSave={onSave} />
          </li>
        ) : (
          <li key={card.id}>
            <span className="im-cards__text">
              <strong lang={card.language}>{card.word}</strong>
              <span lang={card.language}>{card.clue}</span>
            </span>
            <Button
              aria-label={`${t("imposterGame.cards.edit")}: ${card.word}`}
              onClick={() => onEdit(card.id)}
              title={t("imposterGame.cards.edit")}
              variant="secondary"
            >
              <Icon name="pencil" />
            </Button>
            <ConfirmButton
              armedLabel={`${t("imposterGame.cards.removeAsk")}: ${card.word}`}
              idleLabel={`${t("imposterGame.cards.remove")}: ${card.word}`}
              onConfirm={() => onRemove(card.id)}
            >
              <Icon name="trash" />
            </ConfirmButton>
          </li>
        ),
      )}
    </ul>
  );
}

function EditRow({
  card,
  onCancel,
  onSave,
}: {
  readonly card: CustomImposterCard;
  readonly onCancel: () => void;
  readonly onSave: (id: number, draft: Draft) => Promise<void>;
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
      <div className="im-cards__buttons">
        <Button onClick={onCancel} variant="secondary">
          {t("imposterGame.cards.cancel")}
        </Button>
        <Button type="submit" variant="success">
          {t("imposterGame.cards.save")}
        </Button>
      </div>
    </form>
  );
}

function CardForm({
  cardLanguage,
  onAdd,
}: {
  readonly cardLanguage: SupportedLanguage;
  readonly onAdd: (draft: Draft) => Promise<boolean>;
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
