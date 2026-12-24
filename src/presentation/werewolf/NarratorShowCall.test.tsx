import { fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { createWerewolfSession, type WerewolfSession } from "../../business/games/werewolf/session";
import { createWerewolf, transitionWerewolf } from "../../business/games/werewolf/stateMachine";
import { createGameHubI18n } from "../../i18n";
import { FeedbackProvider } from "../game-kit";
import { NarratorView } from "./NarratorView";

const names = "Anna,Ben,Cleo,Dora,Emil,Finn,Gina,Hans,Ida,Jan";

/** A game whose drunk has the given role without knowing it, at the start of the first night. */
function drunkAs(role: "bodyguard" | "spellcaster"): WerewolfSession {
  for (let seed = 1; seed < 2000; seed++) {
    let value = seed;
    const random = () => (value = (value * 48271) % 2147483647) / 2147483647;
    let state = createWerewolf(names, "Max", random, [role], {
      attackOnFirstNight: true,
      drunk: true,
      wolfCount: 2,
    })!;
    if (state.players.find((player) => player.name === state.drunk!.player)!.role !== role)
      continue;
    for (const player of state.players)
      state = transitionWerewolf(state, { type: "roleSeen", player: player.name });
    return createWerewolfSession(state);
  }
  throw new Error("no such game");
}

function Harness({ start }: { readonly start: WerewolfSession }) {
  const [session, setSession] = useState(start);
  return (
    <NarratorView
      onEnd={() => undefined}
      onPlayAgain={() => undefined}
      onRules={() => undefined}
      onSession={setSession}
      session={session}
    />
  );
}

/** Taps the way a narrator does until the morning comes; returns the button that made the sound. */
function playNight(heard: () => boolean): string | undefined {
  let tapped: string | undefined;
  const order = [
    ".kit-veil, .kit-rest",
    ".ww-truerole__close",
    ".ww-nav .button--success:not(:disabled)",
    ".ww-script__check:not(:disabled):not([aria-label^='Undo'])",
    ".ww-script__wake:not(:disabled)",
    ".ww-guide__confirm:not(:disabled)",
    ".ww-person:not(:disabled)",
    ".ww-ability:not(:disabled)",
  ];
  for (let step = 0; step < 60; step++) {
    if (document.querySelector('.kit-veil[data-time="day"]')) break;
    const next = order.map((selector) => document.querySelector(selector)).find(Boolean);
    if (!next) break;
    const before = heard();
    fireEvent.click(next);
    if (!before && heard()) tapped = next.className;
  }
  return tapped;
}

describe("the call for show for the drunk", () => {
  it.each([
    ["bodyguard", "door"],
    ["spellcaster", "hush"],
  ] as const)("sounds like the real call of the %s", async (role, sound) => {
    const player = {
      canVibrate: false,
      play: vi.fn(),
      ambience: vi.fn(),
      loop: vi.fn(),
      setVolume: vi.fn(),
      vibrate: vi.fn(),
    };
    const i18n = await createGameHubI18n("en");
    render(
      <I18nextProvider i18n={i18n}>
        <FeedbackProvider player={player}>
          <Harness start={drunkAs(role)} />
        </FeedbackProvider>
      </I18nextProvider>,
    );
    const tapped = playNight(() => player.play.mock.calls.some(([cue]) => cue === sound));
    // At the skip, the moment at which a real call has its choice; not only when the narrator goes on.
    expect(tapped).toContain("ww-ability--skip");
  });
});
