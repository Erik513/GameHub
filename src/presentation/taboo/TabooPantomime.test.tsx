import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { expect, it } from "vitest";
import { tabooStandardCards } from "../../data/tabooStandardCards";
import { createGameHubI18n } from "../../i18n";
import { openGameSettings } from "../testing/gameSettings";
import { TabooCardWords } from "./TabooCardWords";
import { TabooSetup } from "./TabooSetup";
import { pantomimeCards } from "../../data/tabooPantomimeCards";

it.each([
  ["en", "Pantomime", "Actions", "Everyday life"],
  ["de", "Pantomime", "Tätigkeiten", "Alltag"],
] as const)(
  "offers the pantomime categories after choosing the pantomime style (%s)",
  async (language, label, mimeCategory, tabooCategory) => {
    const user = userEvent.setup();
    const i18n = await createGameHubI18n(language);
    render(
      <I18nextProvider i18n={i18n}>
        <TabooSetup cardLanguage={language} cards={tabooStandardCards} roundChoices={[1]} />
      </I18nextProvider>,
    );
    openGameSettings();
    expect(screen.getByRole("checkbox", { name: tabooCategory })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: mimeCategory })).toBeNull();
    await user.click(screen.getByRole("radio", { name: label }));
    expect(screen.getByRole("checkbox", { name: mimeCategory })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: tabooCategory })).toBeNull();
  },
);

it.each([
  ["en", "Pantomime: no talking, no sounds"],
  ["de", "Pantomime: nicht sprechen, keine Geräusche"],
] as const)("shows a pantomime card without forbidden words (%s)", async (language, note) => {
  const i18n = await createGameHubI18n(language);
  const card = pantomimeCards.find((entry) => entry.language === language)!;
  render(
    <I18nextProvider i18n={i18n}>
      <TabooCardWords card={card} />
    </I18nextProvider>,
  );
  expect(screen.getByText(note)).toBeInTheDocument();
  expect(screen.queryByRole("list")).toBeNull();
});
