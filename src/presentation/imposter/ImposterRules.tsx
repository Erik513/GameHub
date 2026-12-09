import { useTranslation } from "react-i18next";
import { RulesDialog, RulesSection } from "../game-kit";

const parts = ["goal", "cards", "hints", "vote", "end", "giver"] as const;

/** The rules of Imposter: short sentences, one line of the translation per list entry. */
export function ImposterRules({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <RulesDialog onClose={onClose} open={open} title={t("imposterGame.rules.title")}>
      {parts.map((part) => (
        <RulesSection key={part} title={t(`imposterGame.rules.${part}Title`)}>
          <ul className="kit-rules-list">
            {t(`imposterGame.rules.${part}`)
              .split("\n")
              .map((line) => (
                <li key={line}>{line}</li>
              ))}
          </ul>
        </RulesSection>
      ))}
    </RulesDialog>
  );
}
