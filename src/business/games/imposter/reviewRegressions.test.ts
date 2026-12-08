import { expect, it } from "vitest";
import { createImposter, transitionImposter } from "./stateMachine";

type State = ReturnType<typeof transitionImposter>;
const choose = (state: State, mode: "table" | "secret") =>
  state.status === "vote"
    ? transitionImposter(state, { type: "voteMode", kind: state.kind, mode })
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
it("lets the found imposter win by the last guess, with no second attempt", () => {
  let s = start();
  s = choose(transitionImposter(s, { type: "vote", round: 1 }), "table");
  s = transitionImposter(s, { type: "tableResult", kind: "early", leaders: [s.imposter] });
  expect(s.status).toBe("guess");
  s = transitionImposter(s, { type: "guess", correct: true });
  expect(s).toMatchObject({ status: "finished", winner: "imposter" });
  expect(transitionImposter(s, { type: "guess", correct: false })).toBe(s);
});
it("takes a three-way secret early tie into round two, then a valid final vote", () => {
  let s = choose(transitionImposter(start(), { type: "vote", round: 1 }), "secret");
  for (let i = 0; i < 3; i++)
    s = transitionImposter(s, {
      type: "ballot",
      kind: "early",
      voter: players[(i + 2) % 3]!,
      candidate: players[i]!,
    });
  expect(s).toMatchObject({ status: "hints", round: 2 });
  s = transitionImposter(s, { type: "vote", round: 2 });
  expect(s).toMatchObject({ status: "vote", kind: "final" });
});
it("limits a runoff to tied candidates and resolves an identified imposter normally", () => {
  let s = transitionImposter(start(), { type: "continue", round: 1 });
  s = choose(transitionImposter(s, { type: "vote", round: 2 }), "table");
  const other = players.find((p) => p !== s.imposter)!;
  s = transitionImposter(s, { type: "tableResult", kind: "final", leaders: [s.imposter, other] });
  s = choose(s, "table");
  s = transitionImposter(s, { type: "tableResult", kind: "runoff", leaders: [s.imposter] });
  expect(s.status).toBe("guess");
  expect(transitionImposter(s, { type: "guess", correct: false })).toMatchObject({
    status: "finished",
    winner: "group",
  });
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
