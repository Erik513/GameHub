import { act, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { expect, it } from "vitest";
import { createGameHubI18n } from "../i18n";
import { createStorageProblems } from "../infrastructure/storageProblems";
import { SaveFailedNotice } from "./SaveFailedNotice";

it.each([
  ["en", "Could not save."],
  ["de", "Speichern nicht möglich."],
] as const)("warns in %s when something could not be saved", async (language, start) => {
  const i18n = await createGameHubI18n(language);
  const problems = createStorageProblems();
  render(
    <I18nextProvider i18n={i18n}>
      <SaveFailedNotice problems={problems} />
    </I18nextProvider>,
  );
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();

  act(() => problems.report());

  expect(screen.getByRole("alert")).toHaveTextContent(start);
});
