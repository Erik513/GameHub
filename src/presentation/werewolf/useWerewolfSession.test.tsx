import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { ArchivedWerewolfGame } from "../../business/games/werewolf/gameArchive";
import { eventChoices } from "../../business/games/werewolf/eventChoices";
import { emptyFixedDraft } from "../../business/games/werewolf/fixedConfiguration";
import {
  chooseNarrator,
  emptyWerewolfLineup,
  setParticipants,
} from "../../business/games/werewolf/lineup";
import { emptyVariableDraft } from "../../business/games/werewolf/variableConfiguration";
import { GameSettingsMemoryProvider } from "../game-kit";
import { useWerewolfSession } from "./useWerewolfSession";

const names = "Anna Ben Cleo Dora Emil Finn Gina Hans Ida Jan Kim Lea Max".split(" ");
const lineup = chooseNarrator(setParticipants(emptyWerewolfLineup, names), "Max");
const input = {
  fixedDraft: emptyFixedDraft,
  lineup,
  mode: "fixed" as const,
  random: () => 0.3,
  variableDraft: emptyVariableDraft,
};

describe("useWerewolfSession", () => {
  it("starts without a game, then starts, advances, undoes and ends", () => {
    const { result } = renderHook(() => useWerewolfSession());
    expect(result.current.session).toBeNull();
    expect(result.current.undo()).toBe("emptyHistory");
    let started = false;
    act(() => {
      started = result.current.start(input);
    });
    expect(started).toBe(true);
    const first = result.current.session!.present;
    expect(first.status).toBe("roles");
    const player = first.players[0]!.name;
    act(() => result.current.advance({ player, type: "roleSeen" }));
    expect(result.current.session!.past).toHaveLength(1);
    let reason: string | null = "x";
    act(() => {
      reason = result.current.undo();
    });
    expect(reason).toBeNull();
    expect(result.current.session!.past).toHaveLength(0);
    act(() => result.current.end());
    expect(result.current.session).toBeNull();
  });

  it("keeps the log of the last game after it has ended", () => {
    const stored = new Map<string, unknown>();
    const memory = {
      read: (key: string) => stored.get(key),
      write: (key: string, value: unknown) => void stored.set(key, value),
    };
    const { result } = renderHook(() => useWerewolfSession(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <GameSettingsMemoryProvider memory={memory}>{children}</GameSettingsMemoryProvider>
      ),
    });

    // Ended while the roles are looked at: nothing was played, so nothing is kept.
    act(() => void result.current.start(input));
    const first = result.current.session!.present.players[0]!.name;
    act(() => result.current.advance({ player: first, type: "roleSeen" }));
    act(() => result.current.end());
    expect(stored.has("werewolf.lastGame")).toBe(false);

    act(() => void result.current.start(input));
    for (const { name } of result.current.session!.present.players)
      act(() => result.current.advance({ player: name, type: "roleSeen" }));
    act(() => result.current.advance(eventChoices(result.current.session!.present)[0]!));
    act(() => result.current.end());
    expect(stored.get("werewolf.game")).toBeNull();
    const log = stored.get("werewolf.lastGame") as ArchivedWerewolfGame;
    expect(log.winner).toBeNull();
    expect(log.players.map((player) => player.name)).toContain(first);
    expect(log.history.some((entry) => entry.kind === "action")).toBe(true);
  });

  it("refuses to start an unplayable game", () => {
    const { result } = renderHook(() => useWerewolfSession());
    let started = true;
    act(() => {
      started = result.current.start({ ...input, random: () => 2 });
    });
    expect(started).toBe(false);
    expect(result.current.session).toBeNull();
  });
});
