import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it } from "vitest";
import { createWerewolfSession, type WerewolfSession } from "../../business/games/werewolf/session";
import { createWerewolf, transitionWerewolf } from "../../business/games/werewolf/stateMachine";
import { createGameHubI18n } from "../../i18n";
import { NarratorView } from "./NarratorView";

/** A day with four living people and a vote about the given number of nominated people. */
function voteSession(count: number): WerewolfSession {
  let state = createWerewolf(
    "Anna,Ben,Cleo,Dora,Emil,Finn,Gina,Hans,Ida,Jan,Kim,Lea",
    "Max",
    () => 0.3,
    [],
    {},
  )!;
  for (const player of state.players)
    state = transitionWerewolf(state, { type: "roleSeen", player: player.name });
  const alive = state.players.slice(0, 4);
  const day = { ...state, alive, nomination: 0, status: "day" as const };
  const nominees = alive.slice(0, count).map((player) => player.name);
  return createWerewolfSession(transitionWerewolf(day, { type: "nominate", night: 1, nominees }));
}

function Harness({
  experienced,
  count,
}: {
  readonly experienced: boolean;
  readonly count: number;
}) {
  const [session, setSession] = useState(() => voteSession(count));
  return (
    <NarratorView
      experienced={experienced}
      onEnd={() => undefined}
      onPlayAgain={() => undefined}
      onRules={() => undefined}
      onSession={setSession}
      session={session}
    />
  );
}

async function show(language: "en" | "de", experienced: boolean, count: number) {
  const i18n = await createGameHubI18n(language);
  const user = userEvent.setup();
  render(
    <I18nextProvider i18n={i18n}>
      <Harness count={count} experienced={experienced} />
    </I18nextProvider>,
  );
  return user;
}

describe("the vote of the narrator", () => {
  it("asks the experienced narrator only for the result of a vote about one person", async () => {
    const user = await show("en", true, 1);
    // The same row as with numbers, without the counter, and the same table of what a number of votes means.
    expect(document.querySelector(".ww-nominee")).not.toBeNull();
    expect(document.querySelector(".ww-nominee__count")).toBeNull();
    expect(document.querySelector(".ww-vote__legend")).not.toBeNull();
    expect(document.querySelector(".ww-vote__leader")!.textContent).toBe("No result yet");
    expect(screen.getByRole("button", { name: "Leaves the game" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm the choice" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Stays in the game" }));
    expect(document.querySelector(".ww-vote__leader")!.textContent).toContain("stays in the game");
    expect(screen.getByRole("button", { name: "Confirm the choice" })).toBeEnabled();
    // Tapping the same result again takes it back.
    await user.click(screen.getByRole("button", { name: "Stays in the game" }));
    expect(screen.getByRole("button", { name: "Confirm the choice" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Leaves the game" }));
    await user.click(screen.getByRole("button", { name: "Confirm the choice" }));
    expect(screen.queryByRole("button", { name: "Leaves the game" })).toBeNull();
  });

  it("lets the experienced narrator tap the winner among several people, in German as well", async () => {
    const user = await show("de", true, 3);
    expect(document.querySelector(".ww-nominee__count")).toBeNull();
    expect(screen.getByText(/Wer hat die meisten Stimmen/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Anna" }));
    expect(document.querySelector(".ww-vote__leader")!.textContent).toContain(
      "Person mit Mehrheit",
    );
    await user.click(screen.getByRole("button", { name: "Ben" }));
    expect(document.querySelector(".ww-vote__leader")!.textContent).toContain("Gleichstand");
    expect(screen.getByRole("button", { name: "Neue Abstimmung" })).toBeEnabled();
  });

  it("keeps the numbers for the beginner", async () => {
    await show("en", false, 3);
    expect(document.querySelectorAll(".ww-nominee").length).toBe(3);
    expect(screen.queryByText(/Who got the most votes/)).toBeNull();
  });
});
