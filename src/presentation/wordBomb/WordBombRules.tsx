import { useTranslation } from "react-i18next";
import { wordBombPromptKinds } from "../../business/games/word-bomb/settings";
import { RulesDialog, RulesSection } from "../game-kit";

/** Every task type with what it asks for, the task as it can look and words that fit it. */
export function WordBombKindList() {
  const { t } = useTranslation();
  return (
    <ul className="wb-types">
      {wordBombPromptKinds.map((kind) => (
        <li key={kind}>
          <h3>{t(`wordBombGame.kinds.${kind}`)}</h3>
          <p>{t(`wordBombGame.kindRules.${kind}.text`)}</p>
          <p className="wb-types__example">
            <span className="wb-types__task">{t(`wordBombGame.examples.${kind}`)}</span>
            <span aria-hidden="true">→</span>
            {t(`wordBombGame.kindRules.${kind}.words`)
              .split(", ")
              .map((word) => (
                <span className="wb-types__word" key={word}>
                  {word}
                </span>
              ))}
          </p>
        </li>
      ))}
    </ul>
  );
}

const parts = ["goal", "setup", "turn", "phone", "mistake", "explosion"] as const;

/** The rules of the word bomb: how a game goes in one tab, the task types in the other. */
export function WordBombRules({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const game = parts.map((part) => (
    <RulesSection key={part} title={t(`wordBombGame.rules.${part}Title`)}>
      {part === "phone" ? (
        // Both ways to play: the phone goes round, or it stays on the table.
        (["phonePass", "phoneCenter"] as const).map((way) => (
          <p key={way}>
            <strong>{t(`wordBombGame.rules.${way}Name`)}:</strong> {t(`wordBombGame.rules.${way}`)}
          </p>
        ))
      ) : (
        <p>{t(`wordBombGame.rules.${part}`)}</p>
      )}
    </RulesSection>
  ));
  return (
    <RulesDialog
      onClose={onClose}
      open={open}
      tabs={[
        { content: <div>{game}</div>, id: "game", label: t("wordBombGame.rules.tabGame") },
        { content: <WordBombKindList />, id: "kinds", label: t("wordBombGame.rules.tabKinds") },
      ]}
      title={t("wordBombGame.rules.title")}
    />
  );
}
