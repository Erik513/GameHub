import { expect, it } from "vitest";
import { createImposter, roleForCurrentPlayer, transitionImposter } from "./stateMachine";

type State = ReturnType<typeof transitionImposter>;
const choose = (state: State, mode: "table" | "secret") =>
  state.status === "vote"
    ? transitionImposter(state, { type: "voteMode", round: state.round, mode })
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

/** Ada is the imposter and Cam begins; each entry is the choice of Cam, Ada and Bea. */
function secretVote(choices: readonly [string, string, string], guessed = false) {
  let state = choose(transitionImposter(start(), { type: "vote", round: 1 }), "secret");
  ["Cam", "Ada", "Bea"].forEach((voter, index) => {
    state = transitionImposter(state, {
      type: "ballot",
      round: 1,
      voter,
      candidate: choices[index]!,
    });
  });
  expect(state.status).toBe("guess");
  return transitionImposter(state, { type: "guess", correct: guessed });
}

it("ends with the one vote, also when it is called after the last round", () => {
  let state = transitionImposter(start(), { type: "continue", round: 1 });
  state = transitionImposter(state, { type: "continue", round: 2 });
  expect(transitionImposter(state, { type: "continue", round: 3 })).toBe(state);
  state = choose(transitionImposter(state, { type: "vote", round: 3 }), "table");
  expect(transitionImposter(state, { type: "tableResult", round: 3, accused: "Eve" })).toBe(state);
  state = transitionImposter(state, { type: "tableResult", round: 3, accused: "Bea" });
  expect(state.status).toBe("guess");
  state = transitionImposter(state, { type: "guess", correct: false });
  expect(state).toMatchObject({ status: "finished", imposterWon: true, groupWinners: [] });
  expect(transitionImposter(state, { type: "guess", correct: true })).toBe(state);
});

it("requires ordered secret ballots for another person", () => {
  const state = choose(transitionImposter(start(), { type: "vote", round: 1 }), "secret");
  const ballot = (voter: string, candidate: string) =>
    ({ type: "ballot", round: 1, voter, candidate }) as const;
  expect(transitionImposter(state, ballot("Cam", "Cam"))).toBe(state);
  expect(transitionImposter(state, ballot("Ada", "Bea"))).toBe(state);
});

it("lets everyone win who chose the imposter, and the imposter who fooled someone", () => {
  expect(secretVote(["Ada", "Cam", "Ada"])).toMatchObject({
    imposterWon: false,
    groupWinners: ["Bea", "Cam"],
  });
  expect(secretVote(["Ada", "Cam", "Cam"])).toMatchObject({
    imposterWon: true,
    groupWinners: ["Cam"],
  });
  expect(secretVote(["Bea", "Cam", "Cam"])).toMatchObject({
    imposterWon: true,
    groupWinners: [],
  });
  expect(secretVote(["Ada", "Cam", "Ada"], true)).toMatchObject({
    imposterWon: true,
    groupWinners: [],
  });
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
    transitionImposter(state, { type: "tableResult", round: 2, accused: "Cam" }),
  ).toMatchObject({ status: "guess" });
});
