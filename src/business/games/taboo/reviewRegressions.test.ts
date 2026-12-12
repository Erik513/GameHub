import { expect, it } from "vitest";
import { createRaceGame, transitionRace, raceActionId } from "./race";
import {
  createCountdownGame,
  transitionCountdown,
  rankCountdownTeams,
  countdownTeamAfter,
} from "./countdown";
import { tiebreakActionId, type TiebreakPart } from "./tiebreak";
import { stepTiebreak, transitionRace as playRace } from "../../../test/tabooEvents";
const teams = [
  { id: "a", name: "A" },
  { id: "b", name: "B" },
  { id: "c", name: "C" },
];
const card = (id: string) => ({
  id,
  language: "en" as const,
  term: `Term ${id}`,
  forbiddenWords: ["alpha", "bravo", "charlie", "delta"] as const,
  categoryId: "everyday",
  difficulty: "easy" as const,
});
it("rejects duplicate race answers and late actions after a restart", () => {
  const setup = createRaceGame({ cardLanguage: "en", target: 2, teams });
  if (!setup.valid) throw Error("setup");
  const start = transitionRace(setup.value, {
    type: "beginRun",
    cards: [card("one"), card("two")],
  });
  if (start.status !== "running") throw Error("start");
  const event = {
    type: "answerCard",
    actionId: raceActionId(start.active),
    outcome: "correct",
    elapsedMs: 1000,
  } as const;
  const once = transitionRace(start, event);
  expect(transitionRace(once, event)).toBe(once);
  expect(once).toMatchObject({ active: { solved: 1 } });
  if (once.status !== "running") throw Error("running");
  const restart = { type: "restartRun", actionId: raceActionId(once.active) } as const;
  const next = transitionRace(transitionRace(once, restart), {
    type: "beginRun",
    cards: [card("three"), card("four")],
  });
  expect(transitionRace(next, restart)).toBe(next);
  expect(transitionRace(next, event)).toBe(next);
  expect(transitionRace(next, { ...event, actionId: undefined } as never)).toBe(next);
});
it("rejects old countdown answers and deadlines after an automatic switch", () => {
  const setup = createCountdownGame({
    cardLanguage: "en",
    budgetMs: 10000,
    teams,
    autoSwitch: true,
  });
  if (!setup.valid) throw Error("setup");
  const start = transitionCountdown(setup.value, { type: "beginTurn", card: card("one") });
  if (start.status !== "running") throw Error("start");
  const event = {
    type: "answerCard",
    actionId: start.active.actionId,
    outcome: "correct",
    elapsedMs: 1000,
    nextCard: card("two"),
  } as const;
  const once = transitionCountdown(start, event);
  expect(transitionCountdown(once, event)).toBe(once);
  expect(once.teams[1]?.remainingMs).toBe(10000);
  expect(
    transitionCountdown(once, {
      type: "timeUp",
      actionId: start.active.actionId,
      nextCard: card("three"),
    }),
  ).toBe(once);
  if (once.status !== "running") throw Error("running");
  const timeout = {
    type: "timeUp",
    actionId: once.active.actionId,
    nextCard: card("three"),
  } as const;
  const next = transitionCountdown(once, timeout);
  expect(transitionCountdown(next, timeout)).toBe(next);
});
it("rejects stale actions even when countdown cards recur in the same turn", () => {
  const setup = createCountdownGame({ cardLanguage: "en", budgetMs: 10000, teams });
  if (!setup.valid) throw Error("setup");
  let state = transitionCountdown(setup.value, { type: "beginTurn", card: card("one") });
  if (state.status !== "running") throw Error("start");
  const old = {
    type: "answerCard",
    actionId: state.active.actionId,
    outcome: "forbiddenWord",
    elapsedMs: 100,
    replacement: card("two"),
  } as const;
  state = transitionCountdown(state, old);
  if (state.status !== "running") throw Error("running");
  state = transitionCountdown(state, {
    type: "answerCard",
    actionId: state.active.actionId,
    outcome: "forbiddenWord",
    elapsedMs: 200,
    replacement: card("one"),
  });
  expect(transitionCountdown(state, old)).toBe(state);
});
it("rejects old race replacement events", () => {
  const setup = createRaceGame({ cardLanguage: "en", target: 2, teams });
  if (!setup.valid) throw Error("setup");
  const start = transitionRace(setup.value, {
    type: "beginRun",
    cards: [card("one"), card("two")],
  });
  if (start.status !== "running") throw Error("start");
  const event = {
    type: "answerCard",
    actionId: raceActionId(start.active),
    outcome: "forbiddenWord",
    elapsedMs: 100,
    replacement: card("three"),
  } as const;
  const once = transitionRace(start, event);
  expect(transitionRace(once, event)).toBe(once);
});
it.each([90000, 91000])(
  "ends the tiebreak at its deadline without counting a late answer (%s)",
  (elapsedMs) => {
    const context = { teams, cardLanguage: "en" as const };
    const begin = stepTiebreak(
      context,
      { contenders: [0, 1], attempts: [], usedCardIds: [] },
      { type: "beginTiebreakAttempt", cards: [card("one"), card("two"), card("three")] },
    );
    if (!begin || !("part" in begin)) throw Error("start");
    for (const outcome of ["correct", "skipped", "forbiddenWord"] as const) {
      const result = stepTiebreak(context, begin.part, {
        type: "answerTiebreak",
        outcome,
        elapsedMs,
        replacement: card("four"),
      });
      expect(result).toMatchObject({
        part: { attempts: [{ solved: 0, timeMs: 90000, results: [] }] },
      });
      expect(result && "part" in result && result.part.active).toBeUndefined();
    }
    const ended = stepTiebreak(context, begin.part, { type: "endTiebreakAttempt", elapsedMs });
    expect(ended).toMatchObject({ part: { attempts: [{ timeMs: 90000 }] } });
  },
);
it("allows an answer immediately before the tiebreak deadline and finishes the last attempt at the limit", () => {
  const context = { teams, cardLanguage: "en" as const };
  const part: TiebreakPart = { contenders: [0, 1], attempts: [], usedCardIds: [] };
  const begin = stepTiebreak(context, part, {
    type: "beginTiebreakAttempt",
    cards: [card("one"), card("two"), card("three")],
  });
  if (!begin || !("part" in begin)) throw Error("start");
  const answered = stepTiebreak(context, begin.part, {
    type: "answerTiebreak",
    outcome: "correct",
    elapsedMs: 89999,
  });
  expect(answered).toMatchObject({ part: { active: { solved: 1 } } });
  const second = stepTiebreak(
    context,
    { ...begin.part, contenders: [0] },
    { type: "answerTiebreak", outcome: "correct", elapsedMs: 91000 },
  );
  expect(second).toMatchObject({ attempts: [{ solved: 0, timeMs: 90000 }], winnerIds: ["a"] });
});
it("keeps equal countdown accounts in team order and finds no surviving opponent", () => {
  const setup = createCountdownGame({ cardLanguage: "en", budgetMs: 10000, teams });
  if (!setup.valid) throw Error("setup");
  expect(rankCountdownTeams(setup.value)).toEqual([0, 1, 2]);
  expect(
    countdownTeamAfter({
      ...setup.value,
      teams: setup.value.teams.map((team, index) => ({ ...team, eliminated: index !== 0 })),
    }),
  ).toBeUndefined();
});
it("keeps normal race results final after the tiebreak and ignores unknown corrections", () => {
  const setup = createRaceGame({
    cardLanguage: "en",
    target: 1,
    teams: teams.slice(0, 2),
    tiebreak: true,
  });
  if (!setup.valid) throw Error("setup");
  let state = setup.value;
  for (let team = 0; team < 2; team++) {
    state = playRace(state, { type: "beginRun", cards: [card(`run${team}`)] });
    if (state.status !== "running") throw Error("run");
    state = playRace(state, {
      type: "answerCard",
      actionId: raceActionId(state.active),
      outcome: "correct",
      elapsedMs: 1000,
    });
  }
  state = playRace(state, { type: "startTiebreak" });
  for (let team = 0; team < 2; team++) {
    state = playRace(state, {
      type: "beginTiebreakAttempt",
      cards: [card(`t${team}a`), card(`t${team}b`), card(`t${team}c`)],
    });
    for (let i = 0; i < 3; i++)
      state = playRace(state, {
        type: "answerTiebreak",
        outcome: "correct",
        elapsedMs: 1000,
      });
  }
  expect(state.status).toBe("finished");
  expect(
    playRace(state, {
      type: "reviseRunResult",
      teamIndex: 0,
      round: 1,
      cardId: "run0",
      outcome: "forbiddenWord",
    }),
  ).toBe(state);
  expect(
    playRace(state, {
      type: "reviseTiebreakResult",
      teamIndex: 0,
      cardId: "missing",
      outcome: "forbiddenWord",
    }),
  ).toBe(state);
});
it("rejects a duplicate answer and a late end of an attempt in the tiebreak", () => {
  const context = { cardLanguage: "en" as const, teams };
  const part: TiebreakPart = { contenders: [0, 1], attempts: [], usedCardIds: [] };
  const begin = stepTiebreak(context, part, {
    type: "beginTiebreakAttempt",
    cards: [card("one"), card("two"), card("three")],
  });
  if (!begin || !("part" in begin) || !begin.part.active) throw Error("begin");
  const actionId = tiebreakActionId(begin.part.active);
  const event = { type: "answerTiebreak", actionId, outcome: "correct", elapsedMs: 1000 } as const;
  const once = stepTiebreak(context, begin.part, event);
  if (!once || !("part" in once)) throw Error("answer");
  expect(once.part.active).toMatchObject({ solved: 1 });
  expect(stepTiebreak(context, once.part, event)).toBeUndefined();
  expect(
    stepTiebreak(context, once.part, { type: "endTiebreakAttempt", actionId, elapsedMs: 2000 }),
  ).toBeUndefined();
});
