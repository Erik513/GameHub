import { fireEvent, render, screen, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { gameCatalog, type GameModuleDescriptor } from "../app/gameCatalog";
import { createGameHubI18n } from "../i18n";
import { AppShell } from "./AppShell";
import { GamePreviewPage } from "./GamePreviewPage";
import { PlayerRosterProvider } from "./game-kit";
import { GameSelectionPage } from "./GameSelectionPage";

async function renderWithI18n(language: "en" | "de", ui: React.ReactNode) {
  const i18n = await createGameHubI18n(language);
  return render(<I18nextProvider i18n={i18n}>{ui}</I18nextProvider>);
}

const taboo = gameCatalog.find((game) => game.id === "taboo") as GameModuleDescriptor;
/** The catalog with Imposter as a game in development, to test the label and the order of such a game. */
const catalogWithPreview = gameCatalog.map((game) =>
  game.id === "imposter" ? { ...game, availability: "preview" as const } : game,
);

describe("GamePreviewPage", () => {
  it("shows the development description for a game without a playable screen", async () => {
    await renderWithI18n("en", <GamePreviewPage game={taboo} />);
    expect(screen.getByRole("heading", { name: "Taboo" })).toBeVisible();
    expect(screen.getByText(/already part of GameHub/)).toBeVisible();
  });

  it("shows the playable screen instead of the description when one is provided", async () => {
    await renderWithI18n(
      "de",
      <GamePreviewPage game={taboo}>
        <p>Spielinhalt</p>
      </GamePreviewPage>,
    );
    expect(screen.getByText("Spielinhalt")).toBeVisible();
    expect(screen.queryByText(/bereits Teil von GameHub/)).not.toBeInTheDocument();
  });
});

describe("GameSelectionPage", () => {
  it("shows an empty state when no game is registered", async () => {
    await renderWithI18n("en", <GameSelectionPage games={[]} onSelect={vi.fn()} />);
    expect(screen.getByText("No games available")).toBeVisible();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("sorts the games: ready first, then in development, planned last, alphabetical in each group", async () => {
    await renderWithI18n(
      "en",
      <GameSelectionPage games={[...catalogWithPreview].reverse()} onSelect={vi.fn()} />,
    );
    const titles = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(titles).toEqual(["Taboo", "Werewolf", "Word bomb", "Imposter"]);
  });

  it("tints the box of every game that can be played, and labels only the one in development", async () => {
    await renderWithI18n("en", <GameSelectionPage games={catalogWithPreview} onSelect={vi.fn()} />);
    const tabooCard = screen.getByRole("heading", { name: "Taboo" }).closest("section")!;
    expect(tabooCard.querySelector(".game-status")).toBeNull();
    expect(tabooCard).toHaveAttribute("data-playable", "true");
    expect(tabooCard).toHaveAttribute("data-accent", "blue");
    const imposterCard = screen.getByRole("heading", { name: "Imposter" }).closest("section")!;
    expect(imposterCard.querySelector(".game-status")).toHaveTextContent("In development");
    // The name stands at the top; the label follows the description.
    const parts = [...imposterCard.querySelector(".game-card__body")!.children].map(
      (part) => part.tagName,
    );
    expect(parts).toEqual(["H2", "P", "SPAN"]);
    // The game in development can be played, too: its box is tinted like the finished one.
    expect(imposterCard).toHaveAttribute("data-playable", "true");
  });

  it("opens a game in development in the published app, too, with its label", async () => {
    vi.stubEnv("DEV", false);
    try {
      await renderWithI18n(
        "en",
        <GameSelectionPage games={catalogWithPreview} onSelect={vi.fn()} />,
      );
      // The finished game and the game in development come first and can be opened; the planned ones cannot.
      const buttons = screen.getAllByRole("button", { name: "Play" });
      expect(buttons[0]).toBeEnabled();
      expect(buttons[1]).toBeEnabled();
      expect(buttons[2]).toBeEnabled();
      expect(buttons[3]).toBeEnabled();
      for (const closed of buttons.slice(4)) expect(closed).toBeDisabled();
      // Games that cannot be opened are darker; the others are not. The game in development keeps its label.
      const cards = screen.getAllByRole("heading", { level: 2 }).map((h) => h.closest("section")!);
      expect(cards[0]).not.toHaveAttribute("data-locked");
      expect(cards[1]).not.toHaveAttribute("data-locked");
      expect(cards[1]).not.toHaveTextContent("In development");
      expect(cards[2]).not.toHaveTextContent("In development");
      expect(cards[3]).toHaveTextContent("In development");
      for (const card of cards.slice(4)) expect(card).toHaveAttribute("data-locked", "true");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("keeps a planned game closed and darker", async () => {
    const onSelect = vi.fn();
    const planned = { ...gameCatalog[0], availability: "planned" } as const;
    await renderWithI18n("en", <GameSelectionPage games={[planned]} onSelect={onSelect} />);
    const card = screen.getByRole("heading", { level: 2 }).closest("section")!;
    expect(card).toHaveAttribute("data-locked", "true");
    expect(card).not.toHaveAttribute("data-playable");
    const play = screen.getByRole("button", { name: "Play" });
    expect(play).toBeDisabled();
    fireEvent.click(play);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("only lets players open games that are not merely planned", async () => {
    const onSelect = vi.fn();
    await renderWithI18n("en", <GameSelectionPage games={gameCatalog} onSelect={onSelect} />);
    for (const planned of screen.getAllByRole("button", { name: "Play" }).slice(4)) {
      expect(planned).toBeDisabled();
      fireEvent.click(planned);
    }
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Play" }).at(1)!);
    expect(onSelect).toHaveBeenCalledWith(taboo);
  });
});

describe("AppShell", () => {
  it("opens the settings, closes them again and keeps the page content", async () => {
    await renderWithI18n(
      "en",
      <AppShell onLanguageChange={vi.fn()}>
        <p>Page content</p>
      </AppShell>,
    );
    expect(screen.getByText("Page content")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Close game" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the game title and the way back to the hub inside a game", async () => {
    const onCloseGame = vi.fn();
    await renderWithI18n(
      "en",
      <AppShell gameTitle="Taboo" onCloseGame={onCloseGame} onLanguageChange={vi.fn()}>
        <p>Game</p>
      </AppShell>,
    );
    expect(screen.getByText("Taboo")).toBeVisible();
    expect(screen.queryByRole("link", { name: "GameHub" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close game" }));
    expect(onCloseGame).toHaveBeenCalledOnce();
  });
});

describe("header of the app", () => {
  const store = { read: () => ["Anna"], write: () => undefined };
  const buttons = () =>
    within(document.querySelector<HTMLElement>("header")!)
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label") ?? button.textContent);

  it("has the settings at the top right and the players button next to it in the hub", async () => {
    await renderWithI18n(
      "en",
      <PlayerRosterProvider store={store}>
        <AppShell onLanguageChange={vi.fn()}>
          <p>Page</p>
        </AppShell>
      </PlayerRosterProvider>,
    );
    expect(buttons()).toEqual(["Player list", "Settings"]);
    expect(document.querySelector(".brand__mark")).toBeNull();
  });

  it("has the home button last at the top right in the main menu of a game, without a dot and without the player list", async () => {
    await renderWithI18n(
      "en",
      <PlayerRosterProvider store={store}>
        <AppShell gameTitle="Taboo" onCloseGame={vi.fn()} onLanguageChange={vi.fn()}>
          <p>Game</p>
        </AppShell>
      </PlayerRosterProvider>,
    );
    // The name is at the left, home at the right. The player list and the settings belong to the GameHub.
    expect(buttons()).toEqual(["Close game"]);
    const header = document.querySelector<HTMLElement>("header")!;
    expect(within(header).getByText("Taboo").closest(".brand")).not.toBeNull();
    expect(document.querySelector(".brand__mark")).toBeNull();
  });
});

describe("GameSelectionPage with the finished games", () => {
  it("lists Imposter with the finished games, playable and without a label", async () => {
    await renderWithI18n("en", <GameSelectionPage games={gameCatalog} onSelect={vi.fn()} />);
    const titles = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(titles.slice(0, 4)).toEqual(["Imposter", "Taboo", "Werewolf", "Word bomb"]);
    const imposterCard = screen.getByRole("heading", { name: "Imposter" }).closest("section")!;
    expect(imposterCard.querySelector(".game-status")).toBeNull();
    expect(imposterCard).toHaveAttribute("data-playable", "true");
  });
});
