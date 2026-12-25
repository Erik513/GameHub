import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { createWerewolfSession, type WerewolfSession } from "../../business/games/werewolf/session";
import { createWerewolf, transitionWerewolf } from "../../business/games/werewolf/stateMachine";
import { createGameHubI18n } from "../../i18n";
import { FeedbackProvider } from "../game-kit";
import { NarratorView } from "./NarratorView";

/** The day of a game in which the hunter is nominated; returns who the others are as well. */
function huntedDay(toughGuy: "wolfOnly" | "anyAttack") {
  let state = createWerewolf(
    "Anna,Ben,Cleo,Dora,Emil,Finn,Gina,Hans,Ida,Jan",
    "Max",
    () => 0.3,
    ["hunter", "toughGuy"],
    { toughGuy, wolfCount: 2 },
  )!;
  for (const player of state.players)
    state = transitionWerewolf(state, { type: "roleSeen", player: player.name });
  const named = (role: string) => state.players.find((player) => player.role === role)!.name;
  const day = { ...state, alive: state.players, nomination: 0, status: "day" as const };
  const session = createWerewolfSession(
    transitionWerewolf(day, { type: "nominate", night: 1, nominees: [named("hunter")] }),
  );
  return { session, toughGuy: named("toughGuy"), villager: named("villager") };
}

function Harness({ start }: { readonly start: WerewolfSession }) {
  const [session, setSession] = useState(start);
  return (
    <NarratorView
      experienced
      onEnd={() => undefined}
      onPlayAgain={() => undefined}
      onRules={() => undefined}
      onSession={setSession}
      session={session}
    />
  );
}

describe("the bell after the shot of the hunter", () => {
  it.each([
    // The tough guy is only wounded, so the bell is for the hunter alone.
    ["toughGuy", "anyAttack", 1],
    ["villager", "anyAttack", 2],
    // Protected against the wolves only: the shot kills him like anybody else.
    ["toughGuy", "wolfOnly", 2],
  ] as const)(
    "tolls for those who really die (shot at the %s, %s)",
    async (target, variant, tolls) => {
      const player = {
        canVibrate: false,
        play: vi.fn(),
        ambience: vi.fn(),
        loop: vi.fn(),
        setVolume: vi.fn(),
        vibrate: vi.fn(),
      };
      const game = huntedDay(variant);
      const i18n = await createGameHubI18n("en");
      render(
        <I18nextProvider i18n={i18n}>
          <FeedbackProvider player={player}>
            <Harness start={game.session} />
          </FeedbackProvider>
        </I18nextProvider>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Leaves the game" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm the choice" }));
      const order = [
        ".kit-veil, .kit-rest",
        ".ww-script__wake:not(:disabled):not([aria-label^='Undo'])",
        ".ww-script__check:not(:disabled):not([aria-label^='Undo'])",
        ".ww-ability:not(.ww-ability--skip):not(:disabled)",
      ];
      for (let step = 0; step < 10 && !document.querySelector(".ww-person"); step++) {
        const next = order.map((selector) => document.querySelector(selector)).find(Boolean);
        if (next) fireEvent.click(next);
      }
      player.play.mockClear();
      const person = [...document.querySelectorAll(".ww-person")].find((entry) =>
        entry.textContent.includes(game[target]),
      )!;
      fireEvent.click(person);
      fireEvent.click(document.querySelector(".ww-guide__confirm")!);
      const heard = () => player.play.mock.calls.map(([cue]) => cue as string);
      expect(heard().filter((cue) => cue === "shot")).toHaveLength(1);
      expect(heard().filter((cue) => cue === "death")).toHaveLength(tolls);
      // Going on does not ring again.
      for (let step = 0; step < 4; step++) {
        const next = document.querySelector(
          ".ww-script__check:not(:disabled):not([aria-label^='Undo']), .ww-nav .button--success:not(:disabled)",
        );
        if (next) fireEvent.click(next);
      }
      expect(heard().filter((cue) => cue === "death")).toHaveLength(tolls);
    },
  );
});
