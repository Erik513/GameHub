import { useTranslation } from "react-i18next";

/**
 * The keys that are not at a button, for the side panel of the turn (`TurnSidebar`): the pause. The keys
 * of the answers stand at their buttons, so the navigation stays the bottom row.
 */
export function useTabooKeyLines(paused: boolean): readonly string[] {
  const { t } = useTranslation();
  return [
    `${t("tabooShortcuts.pause")}: ${t(paused ? "tabooShortcuts.pauseResume" : "tabooShortcuts.pauseHint")}`,
  ];
}
