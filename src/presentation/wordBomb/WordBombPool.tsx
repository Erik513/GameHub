import { useState } from "react";
import { useTranslation } from "react-i18next";
import { wordBombPromptKinds, wordBombPromptsFor } from "../../app/wordBombGame";
import type { SupportedLanguage } from "../../i18n";
import { Button, ConfirmButton, Dialog, Toast, useNotice } from "../components";
import { ActionRow } from "../game-kit";

interface WordBombPoolProps {
  readonly language: SupportedLanguage;
  readonly used: readonly string[];
  readonly onForget: () => void;
}

/** The pool of tasks of the card language: how many are open, a window with all of them, and forgetting the played ones. */
export function WordBombPool({ language, used, onForget }: WordBombPoolProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [forgotten, notifyForgotten] = useNotice<true>();
  const prompts = wordBombPromptsFor(language);
  const played = new Set(used);
  const count = prompts.filter((prompt) => played.has(prompt.id)).length;

  return (
    <div className="wb-pool">
      <p className="wb-hint">
        {t("wordBombGame.pool.open", { open: prompts.length - count, total: prompts.length })}
      </p>
      <ActionRow>
        <Button onClick={() => setOpen(true)} variant="secondary">
          {t("wordBombGame.pool.show")}
        </Button>
        {/* Always there, so nothing moves; locked while nothing was played. */}
        <ConfirmButton
          armedLabel={t("wordBombGame.pool.resetConfirm")}
          disabled={count === 0}
          idleLabel={t("wordBombGame.pool.reset")}
          onConfirm={() => {
            onForget();
            notifyForgotten(true);
          }}
        >
          {t("wordBombGame.pool.reset")}
        </ConfirmButton>
      </ActionRow>
      {forgotten && (
        <Toast key={forgotten.id} tone="success">
          {t("wordBombGame.pool.resetDone")}
        </Toast>
      )}
      <Dialog
        closeLabel={t("settings.close")}
        onClose={() => setOpen(false)}
        open={open}
        size="large"
        title={t("wordBombGame.pool.title")}
      >
        <p className="wb-hint">{t("wordBombGame.pool.legend")}</p>
        <div className="wb-pool__list">
          {wordBombPromptKinds.map((kind) => {
            const tasks = prompts.filter((prompt) => prompt.kind === kind);
            return (
              <details className="wb-pool__kind" key={kind}>
                <summary>
                  <span>{t(`wordBombGame.kinds.${kind}`)}</span>
                  <small>
                    {t("wordBombGame.pool.kindOpen", {
                      open: tasks.filter((task) => !played.has(task.id)).length,
                      total: tasks.length,
                    })}
                  </small>
                </summary>
                <ul>
                  {tasks.map((task) => (
                    <li key={task.id}>{played.has(task.id) ? <s>{task.text}</s> : task.text}</li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </Dialog>
    </div>
  );
}
