import { expect, it } from "vitest";
import {
  createWerewolf,
  currentWerewolfRole,
  transitionWerewolf,
  wakingPlayers,
  werewolfAnnouncement,
  werewolfDrunkReveal,
  type WerewolfEvent,
  type WerewolfSpecialRole,
  type WerewolfState,
} from "./stateMachine";
import { createGuide, describeGuide } from "./narratorGuide";
import { createWerewolfSession } from "./session";
import { lynchEvents } from "./voteTesting";

const names = ["Ada", "Bea", "Cam", "Dan", "Eva", "Flo", "Gia", "Hugo", "Ira"];
const play = (state: WerewolfState, ...events: WerewolfEvent[]) =>
  events.reduce(transitionWerewolf, state);

function deal(
  maskDraw: number,
  roles: WerewolfSpecialRole[] = [],
  hunterShot: "optional" | "required" = "optional",
) {
  let draws = 0;
  return createWerewolf(
    names.join(","),
    "Narrator",
    () => (++draws < names.length ? 0.99 : maskDraw),
    roles,
    { drunk: true, hunterShot },
  )!;
}

const openNight = (state: WerewolfState) =>
  play(state, ...names.map((player) => ({ type: "roleSeen", player }) as const));
const vision = (state: WerewolfState, target = "Ada") =>
  play(
    state,
    { type: "inspect", night: state.night, target },
    { type: "closeVision", night: state.night },
  );
const dawn = (state: WerewolfState) => play(state, { type: "announceMorning", night: state.night });
const dusk = (state: WerewolfState) => play(state, { type: "endDay", night: state.night });
const firstDay = (state: WerewolfState) =>
  dawn(vision(play(openNight(state), { type: "wolvesReady", night: 1 })));

it("tells the narrator that a dead person was still the drunk, and shows nothing special after the reveal", () => {
  const night = dusk(firstDay(deal(0)));
  const morning = vision(play(night, { type: "attack", night: night.night, target: "Ada" }), "Dan");
  const deaths = (state: WerewolfState) =>
    describeGuide(createGuide(createWerewolfSession(state))).deaths;
  expect(deaths(morning).find((death) => death.name === "Ada")).toMatchObject({ masked: true });
  const revealed = { ...morning, drunk: { ...morning.drunk!, revealed: true } } as WerewolfState;
  expect(deaths(revealed).find((death) => death.name === "Ada")).toMatchObject({ masked: false });
});

it("lets the wolves attack the drunk who is a wolf as long as he is the drunk, and he dies like anybody else", () => {
  // Ada is the drunk and really a wolf: the other wolf does not know him, so the wolves may point at him by mistake.
  const night = dusk(firstDay(deal(0)));
  expect(night.status).toBe("wolves");
  expect(wakingPlayers(night)).toEqual(["Bea"]);
  const attacked = play(night, { type: "attack", night: night.night, target: "Ada" });
  expect(attacked).not.toBe(night);
  expect(attacked).toMatchObject({ wolfTarget: { name: "Ada" } });
  // Without protection he dies in the morning, although he is a wolf.
  const morning = vision(attacked, "Dan");
  expect(werewolfAnnouncement(morning).map((entry) => entry.name)).toContain("Ada");
  expect(dawn(morning).alive.map((player) => player.name)).not.toContain("Ada");
  // A wolf who is known (not the drunk any more) is still not a possible target.
  const revealed = {
    ...night,
    drunk: night.drunk && { ...night.drunk, revealed: true },
  } as WerewolfState;
  expect(play(revealed, { type: "attack", night: revealed.night, target: "Ada" })).toBe(revealed);
});

it("requires two wolves and draws the mask only from eligible existing roles", () => {
  expect(
    createWerewolf(names.slice(0, 8).join(","), "Narrator", () => 0, [], { drunk: true }),
  ).toBeNull();
  const maskedWolf = deal(0, ["cupid"]);
  expect(maskedWolf.players.filter((player) => player.role === "wolf")).toHaveLength(2);
  expect(currentWerewolfRole(maskedWolf)).toEqual({ name: "Ada", role: "drunk" });
  expect(werewolfDrunkReveal(maskedWolf)).toBeNull();
  const next = deal(3 / 8, ["cupid"]);
  expect(next.players.find((player) => player.name === next.drunk?.player)).toEqual({
    name: "Eva",
    role: "villager",
  });
  expect(wakingPlayers(openNight(next))).toEqual(["Dan"]);
});

it("keeps a masked wolf detectable, skips a hunt without an active wolf and wakes it on night three", () => {
  const wolves = openNight(deal(0));
  expect(wakingPlayers(wolves)).toEqual(["Bea"]);
  const firstVision = play(
    wolves,
    { type: "wolvesReady", night: 1 },
    { type: "inspect", night: 1, target: "Ada" },
  );
  expect(firstVision).toMatchObject({ status: "vision", isWolf: true });
  const day = dawn(play(firstVision, { type: "closeVision", night: 1 }));
  const secondNight = play(
    day,
    ...lynchEvents(day, "Bea"),
    { type: "announceExile", night: 1 },
    { type: "endDay", night: 1 },
  );
  expect(secondNight).toMatchObject({
    status: "nightCall",
    night: 2,
    call: "wolves",
    drunk: { player: "Ada", revealed: false },
  });
  expect(wakingPlayers(secondNight)).toEqual([]);
  const actual = play(secondNight, { type: "acknowledgeCall", night: 2 });
  expect(actual).toMatchObject({ status: "seer", victim: null });
  const reveal = dusk(dawn(vision(actual)));
  expect(reveal.status).toBe("drunkReveal");
  expect(werewolfDrunkReveal(reveal)).toEqual({ name: "Ada", role: "wolf" });
  expect(play(reveal, { type: "attack", night: 3, target: "Dan" })).toBe(reveal);
  expect(wakingPlayers(play(reveal, { type: "drunkReady", night: 3 }))).toEqual(["Ada"]);
});

it("does not promote the apprentice while the masked seer is alive", () => {
  const wolves = openNight(deal(2 / 9, ["apprenticeSeer"]));
  const noVision = play(wolves, { type: "wolvesReady", night: 1 });
  expect(noVision.status).toBe("nightCall");
  expect(wakingPlayers(noVision)).toEqual([]);
  expect(play(noVision, { type: "acknowledgeCall", night: 1 }).status).toBe("morning");
});

it.each(["optional", "required"] as const)(
  "reveals a dying masked hunter privately before the shot (%s)",
  (hunterShot) => {
    const night = dusk(firstDay(deal(3 / 9, ["hunter"], hunterShot)));
    const morning = vision(play(night, { type: "attack", night: 2, target: "Dan" }));
    expect(werewolfAnnouncement(morning)).toEqual([{ name: "Dan" }]);
    const dying = dawn(morning);
    expect(dying.status).toBe("drunkHunter");
    expect(werewolfDrunkReveal(dying)).toEqual({ name: "Dan", role: "hunter" });
    const shot = { type: "shot", night: 2, target: "Ada" } as const;
    expect(play(dying, shot)).toBe(dying);
    const hunter = play(dying, { type: "drunkReady", night: 2 });
    expect(werewolfAnnouncement(play(hunter, shot))).toEqual([{ name: "Ada" }]);
    const skipped = play(hunter, { ...shot, target: null });
    if (hunterShot === "required") expect(skipped).toBe(hunter);
    else expect(werewolfAnnouncement(skipped)).toEqual([]);
  },
);

it("lets a masked tough guy survive the attack of the wolves like every tough guy (his toughness is bodily)", () => {
  const night = dusk(firstDay(deal(3 / 9, ["toughGuy"])));
  const morning = vision(play(night, { type: "attack", night: 2, target: "Dan" }));
  // Nobody dies in the morning: he is wounded and dies at the end of the following night.
  expect(werewolfAnnouncement(morning)).toEqual([]);
  const day = dawn(morning);
  expect(day).toMatchObject({ status: "day", toughGuyDiesOn: 3 });
  expect(day.alive.some((player) => player.name === "Dan")).toBe(true);
});
