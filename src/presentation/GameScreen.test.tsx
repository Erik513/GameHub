import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { expect, it, vi } from "vitest";
import { createGameHubI18n } from "../i18n";
import { AppShell } from "./AppShell";
import { useGameScreen, type GameScreen } from "./GameChrome";

function Game({ shown, onBack }: { shown: GameScreen; onBack: () => void }) {
  useGameScreen(shown, onBack, { status: "Round 2/5" });
  return <p>{shown}</p>;
}

/** The Back key: the history moves back one entry; the events arrive a moment later. */
async function pressSystemBack() {
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
}

async function renderGame(shown: GameScreen) {
  const i18n = await createGameHubI18n("en");
  const onBack = vi.fn();
  render(
    <I18nextProvider i18n={i18n}>
      <AppShell gameTitle="Game" onCloseGame={vi.fn()} onLanguageChange={vi.fn()}>
        <Game onBack={onBack} shown={shown} />
      </AppShell>
    </I18nextProvider>,
  );
  // Let the guard of the Back key settle.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
  return onBack;
}

it("keeps the header of the main menu in the setup screen and goes back without asking", async () => {
  const onBack = await renderGame("setup");
  const header = within(screen.getByRole("banner"));
  expect(header.getByRole("button", { name: "Close game" })).toBeVisible();
  expect(header.queryByRole("button", { name: "Settings" })).not.toBeInTheDocument();

  await pressSystemBack();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(onBack).toHaveBeenCalledOnce();
});

it("keeps the bar of the game in the end screen and goes back without asking", async () => {
  const onBack = await renderGame("end");
  expect(screen.getByText("Round 2/5")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Close game" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Settings" }));
  expect(screen.getByRole("button", { name: "End game" })).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Close" }));

  await pressSystemBack();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(onBack).toHaveBeenCalledOnce();
});

it("shows the bar of the game while it runs and asks before the Back key ends it", async () => {
  const onBack = await renderGame("game");
  expect(screen.getByText("Round 2/5")).toBeVisible();
  // Without rules and sound the settings button is still there: its window ends the game.
  expect(screen.getByRole("button", { name: "Settings" })).toBeVisible();

  await pressSystemBack();
  expect(screen.getByRole("dialog", { name: "End the game?" })).toBeVisible();
  expect(onBack).not.toHaveBeenCalled();
});

it("leaves the main menu alone: nothing of the game is registered", async () => {
  const onBack = await renderGame("menu");
  expect(
    within(screen.getByRole("banner")).getByRole("button", { name: "Close game" }),
  ).toBeVisible();
  expect(screen.queryByText("Round 2/5")).not.toBeInTheDocument();
  expect(onBack).not.toHaveBeenCalled();
});

it.each([
  ["game", 1],
  ["end", 0],
  ["setup", 0],
  ["menu", 0],
] as const)("keeps the screen on only while a game is running (%s)", async (shown, held) => {
  const i18n = await createGameHubI18n("en");
  const release = vi.fn();
  const keepAwake = vi.fn(() => release);
  const view = render(
    <I18nextProvider i18n={i18n}>
      <AppShell onLanguageChange={vi.fn()} screenWakeLock={{ keepAwake }}>
        <Game onBack={vi.fn()} shown={shown} />
      </AppShell>
    </I18nextProvider>,
  );
  expect(keepAwake).toHaveBeenCalledTimes(held);
  view.unmount();
  expect(release).toHaveBeenCalledTimes(held);
});
