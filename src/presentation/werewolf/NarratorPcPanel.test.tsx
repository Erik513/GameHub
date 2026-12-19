import { render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import { eventChoices } from "../../business/games/werewolf/eventChoices";
import {
  advanceWerewolfSession,
  createWerewolfSession,
  type WerewolfSession,
} from "../../business/games/werewolf/session";
import { createWerewolf } from "../../business/games/werewolf/stateMachine";
import { createGameHubI18n } from "../../i18n";
import { NarratorHarness } from "./narratorTestKit";

/** The narrator view at the PC: all players with their roles stand in a side panel instead of the window of the bar. */

const names = Array.from({ length: 12 }, (_, index) => "P" + index).join(",");

function dealt(): WerewolfSession {
  return createWerewolfSession(
    createWerewolf(names, "Max", () => 0.3, [], { attackOnFirstNight: true, wolfCount: 2 })!,
  );
}

function toMorning(): WerewolfSession {
  let session = dealt();
  for (let step = 0; step < 100 && session.present.status !== "morning"; step++) {
    const events = eventChoices(session.present).filter(
      (event) => !(event.type === "attack" && event.target === null),
    );
    session = advanceWerewolfSession(session, events[0]!);
  }
  return session;
}

function asDesktop(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

afterEach(() => vi.unstubAllGlobals());

async function renderAt(start: () => WerewolfSession) {
  const i18n = await createGameHubI18n("en");
  render(
    <I18nextProvider i18n={i18n}>
      <NarratorHarness start={start} />
    </I18nextProvider>,
  );
}

it("shows all players in a side panel and no overview button at the PC", async () => {
  asDesktop(true);
  await renderAt(toMorning);
  const panel = screen.getByRole("complementary");
  expect(panel).toHaveTextContent("P0");
  expect(panel).toHaveTextContent("P11");
  expect(screen.queryByRole("button", { name: /^All players and roles/ })).toBeNull();
});

it("keeps the overview button and shows no panel on a phone", async () => {
  asDesktop(false);
  await renderAt(toMorning);
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(screen.getByRole("button", { name: /^All players and roles/ })).toBeInTheDocument();
});

it("shows only the names, no roles, in the panel while the roles are dealt", async () => {
  asDesktop(true);
  await renderAt(dealt);
  const panel = screen.getByRole("complementary");
  expect(panel.textContent).toContain("P0");
  expect(panel.querySelector(".ww-overview")).toBeNull();
});
