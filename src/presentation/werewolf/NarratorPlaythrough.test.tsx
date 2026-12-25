import { cleanup, fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { createWerewolfSession, type WerewolfSession } from "../../business/games/werewolf/session";
import {
  createWerewolf,
  type WerewolfSettings,
  type WerewolfSpecialRole,
} from "../../business/games/werewolf/stateMachine";
import { createGameHubI18n } from "../../i18n";
import { FeedbackProvider } from "../game-kit";
import { NarratorView } from "./NarratorView";

/**
 * A narrator plays whole games through the screen alone (random taps on what is enabled): the screen never gets stuck,
 * never throws, and every game that is played to the end shows the winners. This checks that the screen mirrors the
 * whole logic (night roles, day, vote, hunter) and leaves no dead end.
 */

const names = Array.from({ length: 12 }, (_, index) => "P" + index).join(",");

function Harness({
  roles,
  seed,
  settings,
}: {
  readonly roles: readonly WerewolfSpecialRole[];
  readonly seed: number;
  readonly settings: Partial<WerewolfSettings>;
}) {
  const [session, setSession] = useState<WerewolfSession>(() => {
    let word = seed;
    const random = () => {
      word = (Math.imul(word, 1664525) + 1013904223) >>> 0;
      return word / 2 ** 32;
    };
    return createWerewolfSession(createWerewolf(names, "Max", random, roles, settings)!);
  });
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

const isEnabled = (element: Element) => !(element as HTMLButtonElement).disabled;

/** The things a narrator can tap now, with a weight: going on is more likely than fiddling around. */
function candidates(): { element: Element; weight: number }[] {
  const all: { element: Element; weight: number }[] = [];
  const add = (selector: string, weight: number) => {
    for (const element of document.querySelectorAll(selector))
      if (isEnabled(element)) all.push({ element, weight });
  };
  // The deal goes on only after the player has turned the card over.
  add(".ww-deal:not([data-seen]) .ww-deal__face", 4);
  add(".ww-script__wake", 4);
  add(".ww-nav .button--success", 4);
  // Back is rare: it only takes a step back.
  add(".ww-nav .button--secondary", 0.2);
  add(".ww-guide__confirm", 3);
  add(".ww-script__check:not(:disabled)", 3);
  add(".ww-ability", 2);
  add(".ww-person", 2);
  // A list of people that has nobody to choose is closed again (the ability is then skipped).
  add(".ww-guide__close", 0.5);
  // The window with the true role of the drunk is closed with its cross.
  add(".ww-truerole__close", 4);
  // Begin after the role reveal is the button "next" with the text "Begin": covered by .ww-nav .button.
  return all;
}

describe("NarratorView playthrough", () => {
  it.each([
    { roles: [] as WerewolfSpecialRole[], seed: 3, settings: { attackOnFirstNight: true } },
    {
      roles: ["witch", "hunter", "bodyguard", "cupid", "spellcaster"] as WerewolfSpecialRole[],
      seed: 5,
      settings: { amulet: true, attackOnFirstNight: true, wolfCount: 2 },
    },
    {
      roles: ["hunter", "witch", "tanner", "toughGuy"] as WerewolfSpecialRole[],
      seed: 11,
      settings: {
        attackOnFirstNight: true,
        drunk: true,
        hunterShot: "required" as const,
        wolfCount: 2,
      },
    },
    {
      roles: [
        "apprenticeSeer",
        "paranormalInvestigator",
        "nightGuest",
        "mayor",
      ] as WerewolfSpecialRole[],
      seed: 14,
      settings: { amulet: true, attackOnFirstNight: true, mayor: "hammer" as const, wolfCount: 2 },
    },
    {
      roles: ["magician", "hunter", "idiot", "mayor"] as WerewolfSpecialRole[],
      seed: 8,
      settings: { attackOnFirstNight: false, mayor: "hammer" as const, wolfCount: 2 },
    },
  ])(
    "plays a game to the end with taps alone: $roles",
    async ({ roles, seed, settings }) => {
      const i18n = await createGameHubI18n("en");
      const player = {
        canVibrate: false,
        play: vi.fn(),
        ambience: vi.fn(),
        loop: vi.fn(),
        setVolume: vi.fn(),
        vibrate: vi.fn(),
      };
      render(
        <I18nextProvider i18n={i18n}>
          <FeedbackProvider player={player}>
            <Harness roles={roles} seed={seed} settings={settings} />
          </FeedbackProvider>
        </I18nextProvider>,
      );
      let word = seed * 97;
      const random = () => {
        word = (Math.imul(word, 1664525) + 1013904223) >>> 0;
        return word / 2 ** 32;
      };
      let finished = false;
      // The role that is awake, and whether its card had a skip button at the last step.
      let before: { role: string; skip: boolean } | null = null;
      for (let step = 0; step < 7000; step++) {
        if (document.querySelector(".ww-winners")) {
          finished = true;
          break;
        }
        // A button that is switched off never carries the frame of "press this next".
        for (const skip of document.querySelectorAll<HTMLButtonElement>(
          ".ww-ability--skip:disabled",
        ))
          expect(skip.hasAttribute("data-next"), "framed skip button at step " + step).toBe(false);
        // A button that looks ready (green) can be pressed, and one that cannot be pressed never looks ready.
        for (const ability of document.querySelectorAll<HTMLButtonElement>(".ww-ability"))
          if (ability.dataset.state === "ready")
            expect(ability.disabled, "ready but switched off at step " + step).toBe(false);
        // The skip button of a role stays where it is for the whole step of that role (the controls do not jump): it is
        // switched off after the ability was used, but it does not vanish.
        const card = [...document.querySelectorAll<HTMLElement>(".ww-role-card")].find((entry) =>
          entry.querySelector(".ww-role-card__role"),
        );
        const now = card
          ? {
              // The step of a role is told apart by its role and the first line of its script (the holder of the amulet
              // may have a role of his own that wakes up right after him).
              role:
                (card.getAttribute("aria-label") ?? "") +
                " / " +
                (document.querySelector(".ww-script__step")?.textContent ?? ""),
              skip: card.querySelector(".ww-ability--skip") !== null,
            }
          : null;
        if (before?.skip && now?.role === before.role)
          expect(now.skip, "skip button of " + now.role + " vanished at step " + step).toBe(true);
        before = now;
        // The scene of the night and of the day would end by itself; here it is tapped away.
        const veil = document.querySelector(".kit-veil, .kit-rest");
        if (veil) fireEvent.click(veil);
        const options = candidates();
        if (options.length === 0) {
          const buttons = [...document.querySelectorAll("button")]
            .map((button) =>
              (button.getAttribute("aria-label") ?? button.textContent ?? "").slice(0, 30),
            )
            .join(" | ");
          throw new Error("stuck at step " + step + ": " + buttons);
        }
        const total = options.reduce((sum, option) => sum + option.weight, 0);
        let pick = random() * total;
        const chosen = options.find((option) => (pick -= option.weight) < 0) ?? options[0]!;
        const heardBefore = player.play.mock.calls.length;
        const tapped = chosen.element.getAttribute("aria-label") ?? chosen.element.textContent;
        fireEvent.click(chosen.element);
        // The drunk drinks when the narrator confirms the box, not already when the card is closed.
        if (player.play.mock.calls.slice(heardBefore).some((call) => call[0] === "swallow"))
          expect(tapped).toBe("Task done");
      }
      const last = (document.querySelector(".ww-night")?.textContent ?? "").slice(0, 300);
      cleanup();
      // The last text on the screen helps to find the place where a game does not end.
      expect(finished, last).toBe(true);
      // The sounds of a whole game come at their moments on the real screen.
      const cues = player.play.mock.calls.map(([cue]) => cue as string);
      const loops = player.loop.mock.calls.map(([sound]) => sound as string | null);
      expect(cues).toContain("attack");
      expect(cues.includes("swallow"), "the drunk drinks").toBe(settings.drunk === true);
      expect(loops.includes("bottles"), "the bottles clink").toBe(settings.drunk === true);
      expect(loops.includes("brew"), "the cauldron runs").toBe(roles.includes("witch"));
      expect(loops.includes("magic"), "the magician works").toBe(roles.includes("magician"));
      expect(loops.includes("keys"), "the holder plays with the amulet").toBe(
        settings.amulet === true,
      );
      expect(loops.at(-1)).toBeNull();
      expect(cues.includes("vision"), "the seer sees").toBe(true);
      expect(cues.includes("love"), "the lovers wake to the harp").toBe(roles.includes("cupid"));
      expect(cues.includes("cackle"), "the witch cackles").toBe(roles.includes("witch"));
      expect(cues.includes("hmm"), "the magician hums").toBe(roles.includes("magician"));
      expect(cues.includes("hush"), "somebody is silenced").toBe(roles.includes("spellcaster"));
      expect(cues.includes("creak"), "the mayor stands up").toBe(settings.mayor === "hammer");
      expect(cues.includes("ponder"), "the investigator thinks").toBe(
        roles.includes("paranormalInvestigator"),
      );
    },
    120000,
  );
});
