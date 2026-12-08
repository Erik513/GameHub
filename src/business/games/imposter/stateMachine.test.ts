import { expect, it } from "vitest";
import { createImposter, roleForCurrentPlayer, transitionImposter } from "./stateMachine";

const players = ["Ada", "Bea", "Cam"];
function start(mode: "table" | "secret") {
  const initial = createImposter(
    players.join(","),
    { word: "Kino", clue: "Freizeit" },
    { mode, hint: false },
    () => 0.9,
  )!;
  expect(roleForCurrentPlayer(initial)).toEqual({ role: "imposter", clue: null });
  return players.reduce(
    (state, player) => transitionImposter(state, { type: "roleSeen", player }),
    initial,
  );
}

it("continues after an early tie and resolves a final runoff tie", () => {
  let state = transitionImposter(start("table"), { type: "vote", round: 1 });
  state = transitionImposter(state, { type: "tableResult", kind: "early", leaders: players });
  expect(state).toMatchObject({ status: "hints", round: 2 });
  state = transitionImposter(state, { type: "continue", round: 2 });
  expect(transitionImposter(state, { type: "continue", round: 3 })).toBe(state);
  state = transitionImposter(state, { type: "vote", round: 3 });
  state = transitionImposter(state, {
    type: "tableResult",
    kind: "final",
    leaders: ["Ada", "Bea"],
  });
  expect(transitionImposter(state, { type: "tableResult", kind: "runoff", leaders: ["Cam"] })).toBe(
    state,
  );
  expect(
    transitionImposter(state, { type: "tableResult", kind: "runoff", leaders: ["Ada", "Bea"] }),
  ).toMatchObject({ status: "finished", winner: "imposter" });
});

it("requires ordered secret ballots and gives the identified imposter one guess", () => {
  let state = transitionImposter(start("secret"), { type: "vote", round: 1 });
  const ballot = (voter: string, candidate: string) =>
    ({ type: "ballot", kind: "early", voter, candidate }) as const;
  expect(transitionImposter(state, ballot("Ada", "Ada"))).toBe(state);
  expect(transitionImposter(state, ballot("Bea", "Ada"))).toBe(state);
  state = transitionImposter(state, ballot("Ada", "Bea"));
  state = transitionImposter(state, ballot("Bea", "Ada"));
  state = transitionImposter(state, ballot("Cam", "Ada"));
  expect(state.status).toBe("guess");
  state = transitionImposter(state, { type: "guess", correct: false });
  expect(state).toMatchObject({ status: "finished", winner: "group" });
  expect(transitionImposter(state, { type: "guess", correct: true })).toBe(state);
});

it("validates role setup and exposes the clue only to an enabled imposter", () => {
  const settings = { mode: "table", hint: true } as const;
  const words = { word: "Kino", clue: "Freizeit" };
  expect(createImposter("Ada, Bea", words, settings, () => 0.9)).toBeNull();
  expect(createImposter("Ada, Bea, Cam", { ...words, clue: "" }, settings, () => 0.9)).toBeNull();
  let state = createImposter("Ada, Bea, Cam", words, settings, () => 0.9)!;
  expect(roleForCurrentPlayer(state)).toEqual({ role: "imposter", clue: "Freizeit" });
  expect(transitionImposter(state, { type: "roleSeen", player: "Cam" })).toBe(state);
  state = transitionImposter(state, { type: "roleSeen", player: "Ada" });
  expect(roleForCurrentPlayer(state)).toEqual({ role: "group", word: "Kino" });
  state = transitionImposter(state, { type: "roleSeen", player: "Bea" });
  state = transitionImposter(state, { type: "roleSeen", player: "Cam" });
  expect(roleForCurrentPlayer(state)).toBeNull();
  state = transitionImposter(state, { type: "continue", round: 1 });
  state = transitionImposter(state, { type: "vote", round: 2 });
  expect(
    transitionImposter(state, { type: "tableResult", kind: "final", leaders: ["Cam"] }),
  ).toMatchObject({ winner: "imposter" });
});
