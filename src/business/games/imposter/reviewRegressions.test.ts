import { expect, it } from "vitest";
import { createImposter, transitionImposter } from "./stateMachine";

type State = ReturnType<typeof transitionImposter>;
const choose = (state: State, mode: "table" | "secret") =>
  state.status === "vote"
    ? transitionImposter(state, { type: "voteMode", round: state.round, mode })
    : state;
const players = ["A", "B", "C"];
const start = () => {
  const s = createImposter(
    players.join(","),
    { word: "Kino", clue: "Freizeit" },
    { hint: false },
    () => 0.9,
  )!;
  return players.reduce((s, player) => transitionImposter(s, { type: "roleSeen", player }), s);
};
it.each([
  [true, true, []],
  [false, false, ["B", "C"]],
])("lets the accused imposter guess once (right: %s)", (correct, imposterWon, groupWinners) => {
  let s = choose(transitionImposter(start(), { type: "vote", round: 1 }), "table");
  s = transitionImposter(s, { type: "tableResult", round: 1, accused: s.imposter });
  expect(s.status).toBe("guess");
  s = transitionImposter(s, { type: "guess", correct });
  expect(s).toMatchObject({ status: "finished", imposterWon, groupWinners });
  expect(transitionImposter(s, { type: "guess", correct: !correct })).toBe(s);
});
it("rejects invalid runtime settings before drawing", () => {
  const random = () => {
    throw Error("Must not draw");
  };
  for (const settings of [{ hint: "yes" }, {}, null])
    expect(
      createImposter("A,B,C", { word: "Kino", clue: "Freizeit" }, settings as never, random),
    ).toBeNull();
});
it.each([1, -0.1, NaN, Infinity])("rejects invalid RNG throughout setup %s", (value) => {
  for (let invalidAt = 0; invalidAt < 3; invalidAt++) {
    let calls = 0;
    expect(
      createImposter("A,B,C", { word: "Kino", clue: "Freizeit" }, { hint: false }, () =>
        calls++ === invalidAt ? value : 0.5,
      ),
    ).toBeNull();
  }
});
