import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { StorageProblems } from "../business/shared/storageProblems";
import { Toast, useNotice } from "./components";

/** Says that something could not be saved, wherever in the app it happened. */
export function SaveFailedNotice({ problems }: { readonly problems: StorageProblems }) {
  const { t } = useTranslation();
  const [notice, notify] = useNotice<true>();

  useEffect(() => problems.subscribe(() => notify(true)), [notify, problems]);

  return notice ? (
    <Toast key={notice.id} tone="error">
      {t("feedback.saveFailed")}
    </Toast>
  ) : null;
}
