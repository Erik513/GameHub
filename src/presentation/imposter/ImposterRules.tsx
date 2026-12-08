import { useTranslation } from "react-i18next";
import { RulesDialog, RulesSection } from "../game-kit";

const parts = ["goal", "cards", "hints", "vote", "end"] as const;

/** The rules of Imposter. */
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
          <p>{t(`imposterGame.rules.${part}`)}</p>
        </RulesSection>
      ))}
    </RulesDialog>
  );
}
