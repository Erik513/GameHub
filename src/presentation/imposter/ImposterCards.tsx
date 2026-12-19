import { useRef, useState } from "react";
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
import { downloadTextFile } from "../../infrastructure/downloadTextFile";
import { Button, Icon, Toast, useNotice } from "../components";
import { ActionRow, ChoiceGroup, FileImportInput, ManageScreen, TabPane } from "../game-kit";
import { ImposterCardForm } from "./ImposterCardForm";
import { ImposterCardList } from "./ImposterCardList";
import type { CardDraft } from "./imposterCardDraft";
import type { ImposterCardResult } from "./useImposterCards";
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
  /** The cards that come with the app in the card language; they can only be looked at. */
  readonly standardCards: readonly { readonly word: string; readonly clue: string }[];
  readonly onAdd: (draft: CardDraft) => Promise<ImposterCardResult>;
  readonly onAddAll: (drafts: readonly ImposterCardDraft[]) => Promise<number | "storage">;
  readonly onUpdate: (id: number, draft: CardDraft) => Promise<ImposterCardResult>;
  readonly onRemove: (id: number) => Promise<ImposterCardResult>;
  /** Closes the card manager. */
  readonly onDone: () => void;
}

/** The own cards of Imposter: the list of the cards in the card language, and a form for a new card. */
export function ImposterCards({
  cards,
  cardLanguage,
  standardCards,
  onAdd,
  onAddAll,
  onUpdate,
  onRemove,
  onDone,
}: ImposterCardsProps) {
  const { t } = useTranslation();
  const [notice, notify] = useNotice<Feedback>();
  const [editing, setEditing] = useState<number>();
  const [shown, setShown] = useState<"own" | "standard">("standard");
  const ownInLanguage = cards.filter((card) => card.language === cardLanguage);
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
    downloadTextFile("gamehub-imposter-cards.json", serializeImposterCards(cards));
    notify("exported");
  }

  async function run(action: Promise<ImposterCardResult>, done: Done): Promise<boolean> {
    const result = await action;
    notify(result === "ok" ? done : result);
    return result === "ok";
  }

  return (
    <ManageScreen
      onDone={onDone}
      messages={
        <>
          <FileImportInput
            label={t("imposterGame.cards.import")}
            onFile={(file) => void importFile(file)}
            ref={fileInput}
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
              wholeRows
              header={
                <ChoiceGroup
                  hideLegend
                  initial={shown}
                  legend={t("imposterGame.cards.show")}
                  name="shownCards"
                  onChange={(value) => setShown(value === "standard" ? "standard" : "own")}
                  options={[
                    { label: t("imposterGame.cards.standard"), value: "standard" },
                    { label: t("imposterGame.cards.own"), value: "own" },
                  ]}
                  value={shown}
                />
              }
              footer={
                shown === "own" && (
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
                )
              }
            >
              {shown === "standard" ? (
                <ul className="im-cards im-cards--two">
                  {standardCards.map((card) => (
                    <li key={card.word}>
                      <div className="im-card-row">
                        <strong className="im-card-row__word" lang={cardLanguage}>
                          {card.word}
                        </strong>
                        <span className="im-card-row__clue" lang={cardLanguage}>
                          {card.clue}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <ImposterCardList
                  cards={ownInLanguage}
                  editing={editing}
                  onEdit={setEditing}
                  onRemove={(id) => {
                    setEditing(undefined);
                    void run(onRemove(id), "deleted");
                  }}
                  onSave={async (id, draft) => {
                    const saved = await run(onUpdate(id, draft), "saved");
                    if (saved) setEditing(undefined);
                  }}
                />
              )}
            </TabPane>
          ),
          id: "cards",
          label: t("imposterGame.cards.listTab"),
        },
        {
          content: (
            <ImposterCardForm
              cardLanguage={cardLanguage}
              onAdd={(draft) => run(onAdd(draft), "added")}
            />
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
