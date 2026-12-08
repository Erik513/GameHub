import { useTranslation } from "react-i18next";
import { wordBombPromptKinds } from "../../app/wordBombGame";

/**
 * Every task type with what it asks for, the task as it can look and words that fit it. Shown in the rules and in the
 * info window of the settings.
 */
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
