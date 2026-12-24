import { describe, expect, it } from "vitest";
import {
  continueGuide,
  createGuide,
  describeGuide,
  setVoteCount,
  setVoteResult,
  toggleVoteLeader,
} from "./narratorGuide";
import { createWerewolfSession } from "./session";
import {
  canLead,
  createWerewolf,
  transitionWerewolf,
  voteTieAt,
  type WerewolfEvent,
  type WerewolfState,
} from "./stateMachine";

function deal(): WerewolfState {
  let state = createWerewolf(
    Array.from({ length: 12 }, (_, seat) => "P" + seat).join(","),
    "Narrator",
    () => 0.3,
    [],
    { attackOnFirstNight: true, wolfCount: 2 },
  )!;
  for (const player of state.players) {
    const next = transitionWerewolf(state, { type: "roleSeen", player: player.name });
    expect(next).not.toBe(state);
    state = next;
  }
  return state;
}

/** A day with four living people, in which the given people are nominated. */
function voteAbout(count: number): WerewolfState {
  const start = deal();
  const alive = start.players.slice(0, 4);
  const day: WerewolfState = { ...start, alive, nomination: 0, status: "day" };
  const nominees = alive.slice(0, count).map((player) => player.name);
  const vote = transitionWerewolf(day, { type: "nominate", night: 1, nominees });
  expect(vote.status).toBe("vote");
  return vote;
}

function outcome(
  leaders: readonly string[],
  flags: { rejected?: true; tie?: true } = {},
): WerewolfEvent {
  return { type: "voteOutcome", night: 1, nomination: 1, leaders, ...flags };
}

describe("the vote result without numbers", () => {
  it("lets the person with the most votes leave the game", () => {
    const vote = voteAbout(3);
    if (vote.status !== "vote") throw new Error("vote expected");
    const [one, two] = vote.candidates as [string, string];
    expect(transitionWerewolf(vote, outcome([two]))).toMatchObject({
      status: "exile",
      victim: { name: two },
    });
    // Only nominated people count, nobody twice, at least one, and no "stays" with several nominated people.
    expect(transitionWerewolf(vote, outcome(["somebody else"]))).toBe(vote);
    expect(transitionWerewolf(vote, outcome([one, one]))).toBe(vote);
    expect(transitionWerewolf(vote, outcome([]))).toBe(vote);
    expect(transitionWerewolf(vote, outcome([], { rejected: true }))).toBe(vote);
    expect(transitionWerewolf(vote, { ...outcome([one]), nomination: 7 } as WerewolfEvent)).toBe(
      vote,
    );
  });

  it("holds a second vote among tied people and leaves everybody in the game after a second tie", () => {
    const vote = voteAbout(3);
    if (vote.status !== "vote") throw new Error("vote expected");
    const [one, two] = vote.candidates as [string, string];
    const again = transitionWerewolf(vote, outcome([one, two]));
    expect(again).toMatchObject({ status: "vote", round: 2, candidates: [one, two] });
    expect(transitionWerewolf(again, outcome([one, two]))).toMatchObject({ status: "day" });
  });

  it("decides about one nominated person: leaves, stays or a tie where one is possible", () => {
    const vote = voteAbout(1);
    if (vote.status !== "vote") throw new Error("vote expected");
    const [only] = vote.candidates as [string];
    expect(transitionWerewolf(vote, outcome([only]))).toMatchObject({ status: "exile" });
    expect(transitionWerewolf(vote, outcome([], { rejected: true }))).toMatchObject({
      status: "day",
    });
    // Neither a missing result nor a contradiction is accepted.
    expect(transitionWerewolf(vote, outcome([]))).toBe(vote);
    expect(transitionWerewolf(vote, outcome([only], { rejected: true }))).toBe(vote);
    const tie = transitionWerewolf(vote, outcome([], { rejected: true, tie: true }));
    if (voteTieAt(vote) === null) expect(tie).toBe(vote);
    else expect(tie).toMatchObject({ status: "vote", round: 2 });
  });

  it("is a result the experienced narrator taps in the guide", () => {
    const vote = voteAbout(3);
    if (vote.status !== "vote") throw new Error("vote expected");
    const [one, two] = vote.candidates as [string, string];
    let guide = createGuide(createWerewolfSession(vote));
    expect(describeGuide(guide).canContinue).toBe(false);
    expect(describeGuide(guide).voteOutcome).toBeNull();

    guide = toggleVoteLeader(guide, one);
    expect(describeGuide(guide)).toMatchObject({
      canContinue: true,
      canUndo: true,
      voteOutcome: [one],
    });
    // A second person is a tie; tapping a person again takes the tap back.
    guide = toggleVoteLeader(guide, two);
    expect(describeGuide(guide).voteOutcome).toEqual([one, two]);
    guide = toggleVoteLeader(guide, two);
    guide = toggleVoteLeader(guide, one);
    expect(describeGuide(guide)).toMatchObject({ canContinue: false, canUndo: false });
    expect(toggleVoteLeader(guide, "somebody else")).toBe(guide);

    guide = continueGuide(toggleVoteLeader(guide, two));
    // The guide announces the exile at once: the person has left the game.
    expect(guide.session.present.alive.map((player) => player.name)).not.toContain(two);
  });

  it("is a tap on leaves, stays or tie for one nominated person", () => {
    const vote = voteAbout(1);
    let guide = createGuide(createWerewolfSession(vote));
    // Leaders are only for several nominated people.
    expect(toggleVoteLeader(guide, "P0")).toBe(guide);
    guide = setVoteResult(guide, "stays");
    expect(describeGuide(guide)).toMatchObject({ canContinue: true, voteOutcome: "stays" });
    expect(describeGuide(setVoteResult(guide, "stays")).voteOutcome).toBeNull();
    if (voteTieAt(vote) === null) expect(setVoteResult(guide, "tie")).toBe(guide);
    guide = continueGuide(setVoteResult(guide, "leaves"));
    expect(guide.session.present.alive.map((player) => player.name)).not.toContain("P0");
  });

  it("does not change the way the numbers are entered", () => {
    const vote = voteAbout(3);
    if (vote.status !== "vote") throw new Error("vote expected");
    const [one] = vote.candidates as [string];
    let guide = createGuide(createWerewolfSession(vote));
    guide = setVoteCount(guide, one, 1);
    expect(describeGuide(guide).voteOutcome).toBeNull();
    expect(describeGuide(guide).voteCounts[one]).toBe(1);
  });
});

describe("a tie has to fit the number of votes", () => {
  it("does not let three people tie when the votes cannot be split in three", () => {
    const vote = voteAbout(3);
    if (vote.status !== "vote") throw new Error("vote expected");
    const [one, two, three] = vote.candidates as [string, string, string];
    // Four votes: two against two is possible, three equal numbers are not.
    expect(canLead(vote, vote.candidates, [one, two], "exactly")).toBe(true);
    expect(canLead(vote, vote.candidates, [one, two, three], "atLeast")).toBe(false);
    expect(transitionWerewolf(vote, outcome([one, two, three]))).toBe(vote);
    let guide = createGuide(createWerewolfSession(vote));
    guide = toggleVoteLeader(toggleVoteLeader(guide, one), two);
    expect(describeGuide(guide).voteLeaderChoices).toEqual([one, two]);
    expect(toggleVoteLeader(guide, three)).toBe(guide);
    // A chosen person can be taken back.
    expect(describeGuide(toggleVoteLeader(guide, one)).voteLeaderChoices).toContain(three);
  });
});
