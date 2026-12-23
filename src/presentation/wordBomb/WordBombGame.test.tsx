import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSettingsMemory } from "../../business/shared/gameSettingsMemory";
import { createGameHubI18n } from "../../i18n";
import { GameSettingsMemoryProvider } from "../game-kit";
import { WordBombGame } from "./WordBombGame";

const names = {
  en: {
    start: "Start game",
    startRound: "Start round",
    next: "Next",
    back: "Back",
    boom: "Boom!",
    over: "Game over",
    again: "Back to the main menu",
    playAgain: "Play again",
    ranking: "Ranking",
  },
  de: {
    start: "Spiel starten",
    startRound: "Runde starten",
    next: "Weiter",
    back: "Zurück",
    boom: "Bumm!",
    over: "Spielende",
    again: "Zurück zum Hauptmenü",
    playAgain: "Erneut spielen",
    ranking: "Platzierungen",
  },
} as const;

function memoryWith(entries: Record<string, unknown>) {
  const data = new Map(Object.entries(entries));
  const memory: GameSettingsMemory = {
    read: (key) => data.get(key),
    write: (key, value) => data.set(key, value),
  };
  return { data, memory };
}

async function renderGame(language: "en" | "de", players: string) {
  const i18n = await createGameHubI18n(language);
  const store = memoryWith({ "wordBomb.players": players });
  render(
    <I18nextProvider i18n={i18n}>
      <GameSettingsMemoryProvider memory={store.memory}>
        <WordBombGame cardLanguage={language} onCardLanguageChange={() => undefined} />
      </GameSettingsMemoryProvider>
    </I18nextProvider>,
  );
  return store;
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
/** "Back" and "Next" also name the person who gets the bomb. */
const hand = (label: string) => screen.getByRole("button", { name: new RegExp(`^${label}`) });
const explode = () =>
  act(() => {
    // The longest fuse is 45 seconds.
    vi.advanceTimersByTime(46_000);
  });

/** The buttons of the explosion open after a short lock. */
const unlock = () =>
  act(() => {
    vi.advanceTimersByTime(2_500);
  });

beforeEach(() => {
  vi.useFakeTimers();
  // The first person of the list is drawn to begin.
  vi.spyOn(Math, "random").mockReturnValue(0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe.each(["en", "de"] as const)("word bomb (%s)", (language) => {
  const text = names[language];

  it("plays a game of two to the winner and leads back to the line-up", async () => {
    await renderGame(language, "Lea\nBen");
    press(text.start);
    // The name stands in the box above and in the heading of the start.
    expect(screen.getAllByRole("heading", { name: /Lea/ })).not.toHaveLength(0);
    press(text.startRound);
    // Nothing to take back before the first hand-over, and no remaining time anywhere.
    expect(hand(text.back)).toBeDisabled();
    expect(hand(text.next)).toHaveTextContent("Ben");
    fireEvent.click(hand(text.next));
    expect(hand(text.back)).toHaveTextContent("Lea");
    expect(screen.getByRole("heading", { name: "Ben" })).toBeInTheDocument();
    fireEvent.click(hand(text.back));
    expect(screen.getByRole("heading", { name: "Lea" })).toBeInTheDocument();
    fireEvent.click(hand(text.next));
    explode();
    expect(screen.getByRole("heading", { name: text.boom })).toBeInTheDocument();
    // Ben held the bomb; the word of Lea before could still be challenged.
    const out = screen.getAllByRole("button", { name: /Lea|Ben/ });
    expect(out).toHaveLength(2);
    // Small bombs rain down, and a tap that was meant for "Next" decides nothing: the buttons open a moment later.
    expect(screen.getByTestId("burst")).toHaveTextContent("💣");
    for (const button of out) expect(button).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(2_400);
    });
    expect(out[1]).toBeDisabled();
    unlock();
    fireEvent.click(out[1]!);
    expect(screen.getByRole("region", { name: text.over })).toHaveTextContent("Lea");
    // The loser is second; the main menu shows the line-up, where the names are still there.
    expect(screen.getByRole("list", { name: text.ranking })).toHaveTextContent("2Ben");
    press(text.again);
    expect(screen.getByRole("button", { name: text.start })).toBeInTheDocument();
  });

  it("starts the next game at once with the same players", async () => {
    await renderGame(language, "Lea\nBen");
    press(text.start);
    press(text.startRound);
    explode();
    unlock();
    fireEvent.click(screen.getAllByRole("button", { name: /Lea|Ben/ }).at(-1)!);
    press(text.playAgain);
    expect(screen.getByRole("button", { name: text.startRound })).toBeInTheDocument();
  });
});

it("needs two players before it starts", async () => {
  await renderGame("en", "Lea");
  press("Start game");
  expect(screen.getByRole("alert")).toHaveTextContent("You need at least 2 players.");
  expect(screen.queryByRole("button", { name: "Start round" })).toBeNull();
});

it("keeps at least one task type and remembers the choice", async () => {
  const store = await renderGame("en", "Lea\nBen");
  press("Word bomb settings");
  const chosen = () => screen.getAllByRole("checkbox", { checked: true });
  expect(chosen()).toHaveLength(9);
  for (const button of chosen()) fireEvent.click(button);
  expect(chosen()).toHaveLength(1);
  expect(screen.getByRole("alert")).toHaveTextContent("At least one task type stays selected.");
  expect(store.data.get("wordBomb.kinds")).toHaveLength(1);
});

it.each([
  [
    "en",
    "Word bomb settings",
    "Info about the task types",
    "The word has two identical letters side by side.",
  ],
  [
    "de",
    "Einstellungen der Wortbombe",
    "Info zu den Aufgabentypen",
    "Im Wort stehen zwei gleiche Buchstaben direkt hintereinander.",
  ],
] as const)("explains every task type (%s)", async (language, settings, info, line) => {
  await renderGame(language, "Lea\nBen");
  press(settings);
  press(info);
  const items = screen.getByRole("dialog").querySelectorAll(".wb-types li");
  expect(items).toHaveLength(9);
  expect(screen.getByText(line)).toBeInTheDocument();
});

it("remembers played tasks across matches, shows them in the pool and forgets them", async () => {
  const store = await renderGame("en", "Lea\nBen");
  press("Start game");
  press("Start round");
  expect(store.data.get("wordBomb.used")).toHaveLength(1);
  cleanup();

  const i18n = await createGameHubI18n("en");
  render(
    <I18nextProvider i18n={i18n}>
      <GameSettingsMemoryProvider memory={store.memory}>
        <WordBombGame cardLanguage="en" onCardLanguageChange={() => undefined} />
      </GameSettingsMemoryProvider>
    </I18nextProvider>,
  );
  press("Word bomb settings");
  expect(screen.getByText("Task pool: 174/175 open")).toBeInTheDocument();
  press("View tasks");
  expect(screen.getByRole("dialog").querySelectorAll("s")).toHaveLength(1);
  press("Close");
  press("Reset pool");
  act(() => {
    vi.advanceTimersByTime(500);
  });
  press("Tap again");
  expect(store.data.get("wordBomb.used")).toHaveLength(0);
  expect(screen.getByText("Task pool: 175/175 open")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reset pool" })).toBeDisabled();
  expect(screen.getByText("Tasks reset.")).toBeInTheDocument();
});

it("shows the same seat circle as Werewolf, without a narrator", async () => {
  await renderGame("en", "Lea\nBen\nKim");
  fireEvent.click(screen.getByRole("tab", { name: "Seats" }));
  press("Show seat circle");
  const dialog = screen.getByRole("dialog", { name: "Seat circle" });
  expect(dialog.querySelectorAll(".kit-circle__ring .kit-seat")).toHaveLength(3);
  expect(dialog.querySelector(".kit-seat--narrator")).toBeNull();
});

it("names the players in the side panel of the round and marks the one who holds the bomb", async () => {
  await renderGame("en", "Lea\nBen\nKim");
  press("Start game");
  press("Start round");
  const panel = screen.getByRole("complementary", { name: "Players" });
  const rows = within(panel).getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual(["Lea", "Ben", "Kim"]);
  expect(rows[0]).toHaveAttribute("data-active", "true");
  expect(rows[1]).toHaveAttribute("data-active", "false");
});

it("names the side panel in German", async () => {
  await renderGame("de", "Lea\nBen");
  press("Spiel starten");
  expect(screen.getByRole("complementary", { name: "Spieler" })).toBeInTheDocument();
});

describe("at the PC", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the settings next to the line-up instead of behind the settings button", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    await renderGame("en", "Lea\nBen");
    expect(screen.getByRole("button", { name: "Start game" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Card language" })).toBeInTheDocument();
  });
});
