import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { expect, it, vi } from "vitest";
import {
  parseTabooCardFile,
  selectNewTabooCards,
  serializeTabooCards,
} from "../../business/games/taboo/cardExchange";
import type { TabooCard } from "../../business/games/taboo/model";
import { createGameHubI18n } from "../../i18n";
import { openGameSettings } from "../testing/gameSettings";
import { TabooCardEntry } from "./TabooCardEntry";
import { TabooSetup } from "./TabooSetup";

const ownMime: TabooCard = {
  categoryId: "My mimes",
  difficulty: "easy",
  forbiddenWords: ["", "", "", ""],
  id: "own-1",
  language: "en",
  mime: true,
  term: "Juggling",
};

it("adds an own pantomime card without forbidden words", async () => {
  const user = userEvent.setup();
  const i18n = await createGameHubI18n("en");
  const onAdd = vi.fn((cards: readonly TabooCard[]) => Promise.resolve(cards.length));
  render(
    <I18nextProvider i18n={i18n}>
      <TabooCardEntry cards={[]} disabled={false} onAdd={onAdd} />
    </I18nextProvider>,
  );
  await user.click(screen.getByRole("radio", { name: "Pantomime" }));
  expect(screen.queryByLabelText("Four forbidden words, separated by commas")).toBeNull();
  await user.type(screen.getByLabelText("Name of the new category"), "My mimes");
  await user.type(screen.getByLabelText("Term"), "juggling");
  await user.click(screen.getByRole("button", { name: "Add card" }));
  expect(onAdd).toHaveBeenCalledWith([
    expect.objectContaining({ categoryId: "My mimes", mime: true, term: "Juggling" }),
  ]);
  expect(onAdd.mock.calls[0]![0][0]!.forbiddenWords).toEqual(["", "", "", ""]);
});

it("keeps the kind of a card when exporting and importing, and does not mix it with a Taboo card of the same term", () => {
  const [back] = parseTabooCardFile(serializeTabooCards([ownMime]));
  expect(back).toMatchObject({ mime: true, term: "Juggling" });
  const taboo: TabooCard = {
    ...ownMime,
    forbiddenWords: ["a", "b", "c", "d"],
    id: "own-2",
  };
  delete (taboo as { mime?: true }).mime;
  expect(selectNewTabooCards([ownMime], [taboo])).toHaveLength(1);
  expect(selectNewTabooCards([{ ...ownMime, id: "own-3" }], [ownMime])).toHaveLength(0);
});

it("offers the own pantomime category only with the pantomime style", async () => {
  const user = userEvent.setup();
  const i18n = await createGameHubI18n("en");
  render(
    <I18nextProvider i18n={i18n}>
      <TabooSetup cardLanguage="en" cards={[ownMime]} roundChoices={[1]} />
    </I18nextProvider>,
  );
  openGameSettings();
  expect(screen.queryByRole("checkbox", { name: "My mimes (EN)" })).toBeNull();
  await user.click(screen.getByRole("radio", { name: "Pantomime" }));
  expect(screen.getByRole("checkbox", { name: "My mimes (EN)" })).toBeInTheDocument();
});
