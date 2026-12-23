import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import type { GameSettingsMemory } from "../../business/shared/gameSettingsMemory";
import { createGameHubI18n } from "../../i18n";
import { GameSettingsMemoryProvider } from "../game-kit";
import { ImposterGame } from "./ImposterGame";

const names = ["Lea", "Ben", "Kim"];
const texts = {
  en: {
    start: "Start game",
    show: /Tap: show/,
    imposter: "Imposter",
    next: "Next",
    atTable: /At the table/,
    back: "Back",
    vote: "Vote",
    round2: "Round 2",
    confirm: "Confirm result",
    cast: "Cast vote",
    wrong: "Wrong",
    others: "The others",
    again: "Back to the main menu",
  },
  de: {
    start: "Spiel starten",
    show: /Tippen: Karte anzeigen/,
    imposter: "Imposter",
    next: "Weiter",
    atTable: /Am Tisch/,
    back: "Zurück",
    vote: "Abstimmen",
    round2: "Runde 2",
    confirm: "Ergebnis bestätigen",
    cast: "Stimme abgeben",
    wrong: "Falsch",
    others: "Die anderen",
    again: "Zurück zum Hauptmenü",
  },
} as const;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** What the last rendered game saved. */
let remembered = new Map<string, unknown>();

async function renderGame(language: "en" | "de", entries: Record<string, unknown> = {}) {
  const data = new Map(
    Object.entries<unknown>({ "imposter.players": names.join("\n"), ...entries }),
  );
  remembered = data;
  const memory: GameSettingsMemory = {
    read: (key) => data.get(key),
    write: (key, value) => data.set(key, value),
  };
  const i18n = await createGameHubI18n(language);
  render(
    <I18nextProvider i18n={i18n}>
      <GameSettingsMemoryProvider memory={memory}>
        <ImposterGame cardLanguage={language} onCardLanguageChange={() => undefined} />
      </GameSettingsMemoryProvider>
    </I18nextProvider>,
  );
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const pick = (name: string) => fireEvent.click(screen.getByRole("checkbox", { name }));

/** Shows every card once and returns who the imposter is. */
function deal(language: "en" | "de") {
  const text = texts[language];
  let imposter = "";
  for (const name of names) {
    expect(screen.getByRole("region", { name })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: text.next })).toBeDisabled();
    press(text.show);
    if (screen.queryByText(text.imposter, { selector: "strong" })) imposter = name;
    // The card may stay open: going on covers it.
    press(text.next);
  }
  expect(imposter).not.toBe("");
  return imposter;
}

it.each(["en", "de"] as const)("plays a game with a vote at the table (%s)", async (language) => {
  const text = texts[language];
  await renderGame(language);
  press(text.start);
  const imposter = deal(language);
  press(text.round2);
  press(text.vote);
  press(text.back);
  press(text.vote);
  press(text.atTable);
  press(text.back);
  press(text.atTable);
  expect(screen.getByRole("button", { name: text.confirm })).toBeDisabled();
  pick(imposter);
  press(text.confirm);
  press(text.wrong);
  expect(screen.getByRole("status")).toHaveTextContent(text.others);
  press(text.again);
  expect(screen.getByRole("button", { name: text.start })).toBeInTheDocument();
});

it("collects secret votes and shows who chose whom", async () => {
  await renderGame("en");
  press("Start game");
  const imposter = deal("en");
  const other = names.find((name) => name !== imposter)!;
  press("Vote");
  // Before the first vote it leads back to the hints.
  press("Back");
  press("Vote");
  press(/Secretly/);
  // Back asks the person before again, without showing what they chose.
  fireEvent.click(screen.getAllByRole("checkbox")[0]!);
  press("Cast vote");
  press("Back");
  names.forEach(() => {
    const voter = screen.getByRole("heading", { level: 2 }).textContent;
    // Nobody can vote for themselves, and nobody sees the choice of the one before.
    expect(screen.queryByRole("checkbox", { name: voter })).toBeNull();
    expect(screen.queryByRole("checkbox", { checked: true })).toBeNull();
    pick(voter === imposter ? other : imposter);
    press("Cast vote");
  });
  press("Wrong");
  expect(screen.getByRole("status")).toHaveTextContent("The others");
  expect(screen.getByRole("list", { name: "Who chose whom" })).toHaveTextContent(`→ ${imposter}`);
  expect(screen.getAllByRole("img", { name: "right" })).toHaveLength(2);
});

it("names the players in a side panel and marks the one whose card is next", async () => {
  await renderGame("en");
  fireEvent.click(screen.getByRole("button", { name: texts.en.start }));
  const panel = screen.getByRole("complementary", { name: "Players" });
  const rows = within(panel).getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual(names);
  expect(rows[0]).toHaveAttribute("data-active", "true");
  expect(rows[1]).toHaveAttribute("data-active", "false");
});

it("shows the settings next to the line-up at the PC", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  try {
    await renderGame("de");
    expect(screen.getByRole("button", { name: "Spiel starten" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Kartensprache" })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([
  ["en", "Imposter settings", /Word pool: (\d+)\/(\d+) open/, "Reset pool", "Tap again"],
  [
    "de",
    "Einstellungen für Imposter",
    /Wortpool: (\d+)\/(\d+) offen/,
    "Pool zurücksetzen",
    "Nochmal tippen",
  ],
] as const)(
  "remembers the word of a match and forgets it again (%s)",
  async (language, settings, summary, reset, confirm) => {
    await renderGame(language);
    press(texts[language].start);
    cleanup();
    const [word] = remembered.get("imposter.used") as string[];
    expect(word?.startsWith(`${language}:`)).toBe(true);

    await renderGame(language, { "imposter.used": [word] });
    press(settings);
    const [, open, total] = screen.getByText(summary).textContent.match(summary)!;
    expect(Number(open)).toBe(Number(total) - 1);
    vi.useFakeTimers();
    press(reset);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    press(confirm);
    expect(remembered.get("imposter.used")).toEqual([]);
  },
);
