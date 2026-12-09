import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import type {
  CustomImposterCard,
  ImposterCardRepository,
} from "../../business/games/imposter/customCards";
import type { GameSettingsMemory } from "../../business/shared/gameSettingsMemory";
import { createGameHubI18n } from "../../i18n";
import { GameSettingsMemoryProvider } from "../game-kit";
import { GameChromeContext, type GameExit } from "../GameChrome";
import { ImposterGame } from "./ImposterGame";

const exits: GameExit[] = [];
afterEach(() => {
  vi.useRealTimers();
  exits.length = 0;
});

function memoryRepository(initial: readonly CustomImposterCard[] = [], failing = false) {
  let cards = [...initial];
  let next = 100;
  const repository: ImposterCardRepository = {
    list: () => Promise.resolve(cards),
    add: (card) => {
      if (failing) return Promise.reject(new Error("storage"));
      cards = [...cards, { ...card, id: next }];
      return Promise.resolve(next++);
    },
    update: (id, card) => {
      cards = cards.map((item) => (item.id === id ? { ...card, id } : item));
      return Promise.resolve(true);
    },
    remove: (id) => {
      cards = cards.filter((item) => item.id !== id);
      return Promise.resolve();
    },
  };
  return { repository, current: () => cards };
}

async function renderGame(
  language: "en" | "de",
  repository: ImposterCardRepository | undefined,
  entries: Record<string, unknown> = {},
) {
  const data = new Map(
    Object.entries<unknown>({ "imposter.players": "Lea\nBen\nKim", ...entries }),
  );
  const memory: GameSettingsMemory = {
    read: (key) => data.get(key),
    write: (key, value) => data.set(key, value),
  };
  const i18n = await createGameHubI18n(language);
  render(
    <I18nextProvider i18n={i18n}>
      <GameChromeContext.Provider
        value={(exit) => {
          if (exit) exits.push(exit);
        }}
      >
        <GameSettingsMemoryProvider memory={memory}>
          <ImposterGame
            cardLanguage={language}
            onCardLanguageChange={() => undefined}
            repository={repository}
          />
        </GameSettingsMemoryProvider>
      </GameChromeContext.Provider>
    </I18nextProvider>,
  );
  return data;
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
/** A notification is replaced by the next one, so wait until the text stands there. */
/** The own cards are opened from the settings, like in Taboo. */
const openCards = (settings: string, manage: string, own = "Own") => {
  press(settings);
  press(manage);
  fireEvent.click(screen.getByRole("radio", { name: own }));
};
const message = (text: string | RegExp) =>
  waitFor(() => {
    const found = screen.getByText(text);
    expect(found).toBeInTheDocument();
    return found;
  });

it.each([
  [
    "en",
    "Imposter settings",
    "Manage cards",
    "Add card",
    "Word",
    "Clue word",
    "Add",
    "Card added.",
  ],
  [
    "de",
    "Einstellungen für Imposter",
    "Karten verwalten",
    "Karte hinzufügen",
    "Wort",
    "Hilfswort",
    "Hinzufügen",
    "Karte hinzugefügt.",
  ],
] as const)(
  "adds an own card and shows it in the list (%s)",
  async (language, settings, manage, tab, word, clue, add, added) => {
    const { repository, current } = memoryRepository();
    await renderGame(language, repository);
    openCards(settings, manage, language === "de" ? "Eigene" : "Own");
    fireEvent.click(screen.getByRole("tab", { name: tab }));
    type(word, "  Kino ");
    type(clue, "Freizeit");
    press(add);
    await message(added);
    await waitFor(() => expect(current()).toHaveLength(1));
    expect(current()[0]).toMatchObject({ word: "Kino", clue: "Freizeit", language });
    expect(screen.getByLabelText(word)).toHaveValue("");
  },
);

it("rejects empty cards, a clue like the word, and a word that exists", async () => {
  const { repository, current } = memoryRepository([
    { id: 1, word: "Kino", clue: "Film", language: "en" },
  ]);
  await renderGame("en", repository);
  openCards("Imposter settings", "Manage cards");
  fireEvent.click(screen.getByRole("tab", { name: "Add card" }));
  press("Add");
  await message(/Fill in both fields/);
  type("Word", "Pizza");
  type("Clue word", "pizza");
  press("Add");
  await message(/Fill in both fields/);
  type("Word", "kino");
  type("Clue word", "Cinema");
  press("Add");
  await message(/already exists/);
  expect(current()).toHaveLength(1);
});

it("says when the card could not be saved", async () => {
  const { repository } = memoryRepository([], true);
  await renderGame("en", repository);
  openCards("Imposter settings", "Manage cards");
  fireEvent.click(screen.getByRole("tab", { name: "Add card" }));
  type("Word", "Kino");
  type("Clue word", "Film");
  press("Add");
  await message("The cards could not be saved.");
});

it("changes and deletes an own card of the card language only", async () => {
  const { repository, current } = memoryRepository([
    { id: 1, word: "Kino", clue: "Film", language: "en" },
    { id: 2, word: "Kino", clue: "Film", language: "de" },
    { id: 3, word: "Pizza", clue: "Italy", language: "en" },
  ]);
  await renderGame("en", repository);
  openCards("Imposter settings", "Manage cards");
  expect(await screen.findByText("Pizza")).toBeInTheDocument();
  expect(screen.getAllByText("Kino")).toHaveLength(1);

  press("Edit: Kino");
  const edit = () => within(screen.getByRole("form", { name: /^Edit: / }));
  fireEvent.change(edit().getByLabelText("Clue word"), { target: { value: "Movie" } });
  press("Cancel");
  expect(screen.getByText("Film")).toBeInTheDocument();
  press("Edit: Kino");
  fireEvent.change(edit().getByLabelText("Clue word"), { target: { value: "Kino" } });
  press("Save");
  await message(/Fill in both fields/);
  fireEvent.change(edit().getByLabelText("Clue word"), { target: { value: "Movie" } });
  press("Save");
  await message("Card saved.");
  await waitFor(() => expect(current().find((card) => card.id === 1)?.clue).toBe("Movie"));

  press("Edit: Pizza");
  fireEvent.change(edit().getByLabelText("Word"), { target: { value: "kino" } });
  press("Save");
  await message(/already exists/);
  press("Cancel");

  vi.useFakeTimers();
  press("Edit: Pizza");
  press("Delete: Pizza");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
  press("Tap again to delete: Pizza");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
  expect(current().map((card) => card.id)).toEqual([1, 2]);
  vi.useRealTimers();
  await message("Card deleted.");
});

it("shows a note when there are no own cards, and goes back to the menu", async () => {
  const { repository } = memoryRepository();
  await renderGame("en", repository);
  openCards("Imposter settings", "Manage cards");
  expect(screen.getByText("No own cards in this language yet.")).toBeInTheDocument();
  const exit = [...exits].reverse().find((entry) => entry.back);
  expect(exit).toBeDefined();
  act(() => exit!.run());
  expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
});

it("plays only own cards when chosen, and says when there are none", async () => {
  const { repository } = memoryRepository([
    { id: 1, word: "Raumschiff", clue: "Weltall", language: "en" },
  ]);
  const data = await renderGame("en", repository, { "imposter.cardSource": "custom" });
  press("Imposter settings");
  await screen.findByRole("button", { name: "Manage cards" });
  const source = within(screen.getByRole("group", { name: "Cards" }));
  expect(source.getByRole("radio", { name: "Own" })).toBeChecked();
  fireEvent.click(source.getByRole("radio", { name: "Built-in" }));
  fireEvent.click(source.getByRole("radio", { name: "Own" }));
  expect(data.get("imposter.cardSource")).toBe("custom");
  expect(screen.queryByText(/no own cards/)).toBeNull();
  press("Done");
  press("Start game");
  expect(await screen.findByRole("region", { name: "Lea" })).toBeInTheDocument();
  press(/Tap: show/);
  const secret = screen.getByText(/Raumschiff|Imposter/, { selector: "strong" });
  expect(["Raumschiff", "Imposter"]).toContain(secret.textContent);
});

it("does not start with only own cards when there are none in the language", async () => {
  await renderGame("en", memoryRepository().repository, { "imposter.cardSource": "custom" });
  press("Imposter settings");
  expect(screen.getByText("You have no own cards in this language yet.")).toBeInTheDocument();
  press("Done");
  press("Start game");
  await message("The game could not be started.");
});

it("works without a storage", async () => {
  await renderGame("en", undefined);
  openCards("Imposter settings", "Manage cards");
  fireEvent.click(screen.getByRole("tab", { name: "Add card" }));
  type("Word", "Kino");
  type("Clue word", "Film");
  press("Add");
  await message("The cards could not be saved.");
});

it("exports the own cards as a file and imports them again, keeping the existing ones", async () => {
  const { repository, current } = memoryRepository([
    { id: 1, word: "Kino", clue: "Film", language: "en" },
    { id: 2, word: "Haus", clue: "Dach", language: "de" },
  ]);
  const created: Blob[] = [];
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        created.push(blob);
        return "blob:cards";
      },
      revokeObjectURL: () => undefined,
    }),
  );
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  await renderGame("en", repository);
  openCards("Imposter settings", "Manage cards");
  await screen.findByText("Kino");
  press("Export");
  await message("Cards exported.");
  expect(click).toHaveBeenCalledTimes(1);
  const text = await created[0]!.text();
  expect(text).toContain('"gamehub-imposter-cards"');
  expect(text).toContain("Haus");

  const file = (content: string) => new File([content], "cards.json", { type: "application/json" });
  const upload = (content: string) =>
    fireEvent.change(screen.getByLabelText("Import"), { target: { files: [file(content)] } });
  upload(text);
  await message("Imported cards: 0. Existing cards were kept.");
  upload(
    JSON.stringify({
      format: "gamehub-imposter-cards",
      version: 1,
      cards: [
        { word: "Zug", clue: "Schiene", language: "de" },
        { word: "Kino", clue: "Cinema", language: "en" },
      ],
    }),
  );
  await message("Imported cards: 1. Existing cards were kept.");
  expect(current().map((card) => card.word)).toEqual(["Kino", "Haus", "Zug"]);
  upload("nonsense");
  await message("This file is not a valid GameHub Imposter card file.");
  vi.unstubAllGlobals();
  click.mockRestore();
});

it("says there is nothing to export, and when the import cannot be saved", async () => {
  await renderGame("en", memoryRepository().repository);
  openCards("Imposter settings", "Manage cards");
  press("Export");
  await message("You do not have any own cards to export yet.");
  cleanup();
  await renderGame("en", undefined);
  openCards("Imposter settings", "Manage cards");
  fireEvent.change(screen.getByLabelText("Import"), {
    target: {
      files: [
        new File(
          [
            JSON.stringify({
              format: "gamehub-imposter-cards",
              version: 1,
              cards: [{ word: "Zug", clue: "Schiene", language: "de" }],
            }),
          ],
          "cards.json",
        ),
      ],
    },
  });
  await message("The cards could not be saved.");
});

it("starts with the built-in cards chosen", async () => {
  await renderGame("en", memoryRepository().repository);
  press("Imposter settings");
  expect(
    within(screen.getByRole("group", { name: "Cards" })).getByRole("radio", {
      name: "Built-in",
    }),
  ).toBeChecked();
});

it.each([
  ["en", "Imposter settings", "Manage cards", "Own"],
  ["de", "Einstellungen für Imposter", "Karten verwalten", "Eigene"],
] as const)(
  "lets the built-in cards be looked at, but not changed (%s)",
  async (language, settings, manage, own) => {
    await renderGame(language, memoryRepository().repository);
    press(settings);
    press(manage);
    expect(screen.getAllByRole("listitem")).toHaveLength(120);
    expect(screen.queryByRole("button", { name: /Delete|Löschen|Edit|Ändern/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Export|Exportieren/ })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: own }));
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  },
);

it.each([
  ["en", "Imposter settings", "Word giver", "Done", "Start game", "Ben", "Word", "Clue word"],
  [
    "de",
    "Einstellungen für Imposter",
    "Wortgeber",
    "Fertig",
    "Spiel starten",
    "Ben",
    "Wort",
    "Hilfswort",
  ],
] as const)(
  "plays a round with a word giver who sits out (%s)",
  async (language, settings, mode, done, start, giver, word, clue) => {
    const next = language === "de" ? "Weiter" : "Next";
    const data = await renderGame(language, undefined, {
      "imposter.players": "Lea\nBen\nKim\nMia",
      "imposter.hint": true,
    });
    press(settings);
    fireEvent.click(screen.getByRole("radio", { name: mode }));
    expect(data.get("imposter.mode")).toBe("giver");
    press(done);
    press(start);
    press(next);
    await message(
      language === "en" ? "Choose who thinks up the word." : "Wähle, wer sich das Wort ausdenkt.",
    );
    fireEvent.click(screen.getByRole("checkbox", { name: giver }));
    press(next);
    await message(
      language === "en" ? /Enter a word and a clue word/ : /Gib ein Wort und ein Hilfswort ein/,
    );
    type(word, "Leuchtturm");
    type(clue, "Meer");
    press(next);
    expect(await screen.findByRole("region", { name: "Lea" })).toBeInTheDocument();
    expect(screen.queryByText("Ben")).toBeNull();
    press(/Tap: show|Tippen: Karte/);
    expect(screen.getByText(/Leuchtturm|Imposter/, { selector: "strong" })).toBeInTheDocument();
    expect(data.get("imposter.players")).toBe("Lea\nBen\nKim\nMia");
  },
);

it("does not offer the word giver mode with fewer than four players", async () => {
  await renderGame("en", undefined);
  press("Imposter settings");
  expect(screen.getByRole("radio", { name: "Word giver" })).toBeDisabled();
  press("Info: Word giver");
  expect(screen.getByText("From 4 players")).toHaveAttribute("data-state", "locked");
});

it("plays the normal game when the word giver mode was chosen but players left", async () => {
  await renderGame("en", undefined, { "imposter.mode": "giver" });
  press("Start game");
  expect(await screen.findByRole("region", { name: "Lea" })).toBeInTheDocument();
});

it("explains the word giver mode with an info button in the settings", async () => {
  await renderGame("en", undefined, { "imposter.players": "Lea\nBen\nKim\nMia" });
  press("Imposter settings");
  press("Info: Word giver");
  expect(
    screen.getByText(/thinks up the word \(and the clue word\) for the others/),
  ).toBeInTheDocument();
});

it("lists the possible word givers alphabetically", async () => {
  await renderGame("en", undefined, {
    "imposter.players": "Mia\nBen\nZoe\nAda",
    "imposter.mode": "giver",
  });
  press("Start game");
  const names = screen.getAllByRole("checkbox").map((box) => box.parentElement?.textContent);
  expect(names).toEqual(["Ada", "Ben", "Mia", "Zoe"]);
});

it("frames the next button of the word giver step once everything is filled in", async () => {
  await renderGame("en", undefined, {
    "imposter.players": "Lea\nBen\nKim\nMia",
    "imposter.hint": true,
    "imposter.mode": "giver",
  });
  press("Start game");
  const next = () => screen.getByRole("button", { name: "Next" });
  expect(next()).not.toHaveAttribute("data-next");
  fireEvent.click(screen.getByRole("checkbox", { name: "Ben" }));
  type("Word", "Lighthouse");
  expect(next()).not.toHaveAttribute("data-next");
  type("Clue word", "Sea");
  expect(next()).toHaveAttribute("data-next");
});

it("goes back from the first card to the word giver step and keeps what was entered", async () => {
  await renderGame("en", undefined, {
    "imposter.players": "Lea\nBen\nKim\nMia",
    "imposter.mode": "giver",
  });
  press("Start game");
  fireEvent.click(screen.getByRole("checkbox", { name: "Ben" }));
  type("Word", "Lighthouse");
  press("Next");
  expect(await screen.findByRole("region", { name: "Lea" })).toBeInTheDocument();
  press("Back");
  // The word is covered, so the player who goes back cannot read it.
  expect(screen.getByLabelText("Word")).toHaveAttribute("type", "password");
  expect(screen.getByLabelText("Word")).toHaveValue("Lighthouse");
  // The eye uncovers the word once.
  press("Show word");
  expect(screen.getByLabelText("Word")).toHaveAttribute("type", "text");
  expect(screen.queryByRole("button", { name: "Show word" })).toBeNull();
  expect(screen.getByRole("checkbox", { name: "Ben" })).toBeChecked();
  press("Next");
  expect(await screen.findByRole("region", { name: /Kim|Lea|Mia/ })).toBeInTheDocument();
});

it("has no way back from the first card in the normal game", async () => {
  await renderGame("en", undefined);
  press("Start game");
  expect(await screen.findByRole("button", { name: "Back" })).toBeDisabled();
});

it("shows no eye in the word giver step before anyone went back", async () => {
  await renderGame("en", undefined, {
    "imposter.players": "Lea\nBen\nKim\nMia",
    "imposter.mode": "giver",
  });
  press("Start game");
  expect(screen.queryByRole("button", { name: "Show word" })).toBeNull();
  expect(screen.getByLabelText("Word")).toHaveAttribute("type", "text");
});
