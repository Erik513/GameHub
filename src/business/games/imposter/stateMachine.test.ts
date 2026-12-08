import { expect, it } from "vitest";
import { createImposter, roleForCurrentPlayer, transitionImposter } from "./stateMachine";

type State = ReturnType<typeof transitionImposter>;
const choose = (state: State, mode: "table" | "secret") =>
  state.status === "vote"
    ? transitionImposter(state, { type: "voteMode", kind: state.kind, mode })
    : state;

const players = ["Ada", "Bea", "Cam"];
function start() {
  const initial = createImposter(
    players.join(","),
    { word: "Kino", clue: "Freizeit" },
    { hint: false },
    () => 0.9,
  )!;
  expect(roleForCurrentPlayer(initial)).toEqual({ role: "imposter", clue: null });
  return players.reduce(
    (state, player) => transitionImposter(state, { type: "roleSeen", player }),
    initial,
  );
}

it("continues after an early tie and resolves a final runoff tie", () => {
  let state = choose(transitionImposter(start(), { type: "vote", round: 1 }), "table");
  state = transitionImposter(state, { type: "tableResult", kind: "early", leaders: players });
  expect(state).toMatchObject({ status: "hints", round: 2 });
  state = transitionImposter(state, { type: "continue", round: 2 });
  expect(transitionImposter(state, { type: "continue", round: 3 })).toBe(state);
  state = choose(transitionImposter(state, { type: "vote", round: 3 }), "table");
  state = transitionImposter(state, {
    type: "tableResult",
    kind: "final",
    leaders: ["Ada", "Bea"],
  });
  state = choose(state, "table");
  expect(transitionImposter(state, { type: "tableResult", kind: "runoff", leaders: ["Cam"] })).toBe(
    state,
  );
  expect(
    transitionImposter(state, { type: "tableResult", kind: "runoff", leaders: ["Ada", "Bea"] }),
  ).toMatchObject({ status: "finished", winner: "imposter" });
});

it("requires ordered secret ballots and gives the identified imposter one guess", () => {
  let state = choose(transitionImposter(start(), { type: "vote", round: 1 }), "secret");
  const ballot = (voter: string, candidate: string) =>
    ({ type: "ballot", kind: "early", voter, candidate }) as const;
  // The votes follow the order of the hints: Cam begins here.
  expect(transitionImposter(state, ballot("Cam", "Cam"))).toBe(state);
  expect(transitionImposter(state, ballot("Ada", "Bea"))).toBe(state);
  state = transitionImposter(state, ballot("Cam", "Ada"));
  state = transitionImposter(state, ballot("Ada", "Bea"));
  state = transitionImposter(state, ballot("Bea", "Ada"));
  expect(state.status).toBe("guess");
  state = transitionImposter(state, { type: "guess", correct: false });
  expect(state).toMatchObject({ status: "finished", winner: "group" });
  expect(transitionImposter(state, { type: "guess", correct: true })).toBe(state);
});

it("validates role setup and exposes the clue only to an enabled imposter", () => {
  const settings = { hint: true } as const;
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
  state = choose(transitionImposter(state, { type: "vote", round: 2 }), "table");
  expect(
    transitionImposter(state, { type: "tableResult", kind: "final", leaders: ["Cam"] }),
  ).toMatchObject({ winner: "imposter" });
});
