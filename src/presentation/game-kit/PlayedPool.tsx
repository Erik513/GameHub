import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmButton, Dialog, Toast, useNotice } from "../components";
import { ActionRow } from "./ActionRow";

export interface PlayedPoolGroup {
  readonly id: string;
  /** A heading that opens the group; without it the entries are listed right away. */
  readonly title?: string;
  readonly entries: readonly {
    readonly id: string;
    readonly text: string;
    readonly played: boolean;
  }[];
}

interface PlayedPoolProps {
  readonly groups: readonly PlayedPoolGroup[];
  /** The texts that differ from game to game (tasks, words …). */
  readonly labels: {
    /** The line in the settings, with the number of open entries. */
    readonly summary: (open: number, total: number) => string;
    readonly show: string;
    readonly title: string;
    readonly legend: string;
    readonly resetDone: string;
  };
  readonly onForget: () => void;
}

/**
 * What a game draws from, the same in every game: how many are open, a window with all of them (the played ones crossed
 * out) and forgetting the played ones.
 */
export function PlayedPool({ groups, labels, onForget }: PlayedPoolProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [forgotten, notifyForgotten] = useNotice<true>();
  const entries = groups.flatMap((group) => group.entries);
  const count = entries.filter((entry) => entry.played).length;

  const list = (group: PlayedPoolGroup) => (
    <ul>
      {group.entries.map((entry) => (
        <li key={entry.id}>{entry.played ? <s>{entry.text}</s> : entry.text}</li>
      ))}
    </ul>
  );

  return (
    <div className="kit-pool">
      <p className="kit-pool__hint">{labels.summary(entries.length - count, entries.length)}</p>
      <ActionRow>
        <Button onClick={() => setOpen(true)} variant="secondary">
          {labels.show}
        </Button>
        {/* Always there, so nothing moves; locked while nothing was played. */}
        <ConfirmButton
          armedLabel={t("kitPool.resetConfirm")}
          disabled={count === 0}
          idleLabel={t("kitPool.reset")}
          onConfirm={() => {
            onForget();
            notifyForgotten(true);
          }}
        >
          {t("kitPool.reset")}
        </ConfirmButton>
      </ActionRow>
      {forgotten && (
        <Toast key={forgotten.id} tone="success">
          {labels.resetDone}
        </Toast>
      )}
      <Dialog
        closeLabel={t("settings.close")}
        onClose={() => setOpen(false)}
        open={open}
        size="large"
        title={labels.title}
      >
        <p className="kit-pool__hint">{labels.legend}</p>
        <div className="kit-pool__list">
          {groups.map((group) =>
            group.title === undefined ? (
              <div className="kit-pool__group" key={group.id}>
                {list(group)}
              </div>
            ) : (
              <details className="kit-pool__group" key={group.id}>
                <summary>
                  <span>{group.title}</span>
                  <small>
                    {t("kitPool.open", {
                      open: group.entries.filter((entry) => !entry.played).length,
                      total: group.entries.length,
                    })}
                  </small>
                </summary>
                {list(group)}
              </details>
            ),
          )}
        </div>
      </Dialog>
    </div>
  );
}
