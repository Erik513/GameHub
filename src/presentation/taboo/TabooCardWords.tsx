import { useTranslation } from "react-i18next";
import type { TabooCard } from "../../business/games/taboo/model";

/** Under the term of a card: the four forbidden words, or for a pantomime card the note that nothing may be said. */
export function TabooCardWords({ card }: { readonly card: TabooCard }) {
  const { t } = useTranslation();
  if (card.mime) return <p className="taboo-round__forbidden-label">{t("tabooRound.mimeLabel")}</p>;
  return (
    <>
      <p className="taboo-round__forbidden-label">{t("tabooRound.forbiddenLabel")}</p>
      <ul>
        {card.forbiddenWords.map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>
    </>
  );
}
