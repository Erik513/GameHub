import { expect, it, vi } from "vitest";
import { createLocalStorageGameSettingsMemory } from "./localStorageGameSettingsMemory";
import { createLocalStoragePlayerGroupStore } from "./localStoragePlayerGroupStore";
import { createLocalStoragePlayerRosterStore } from "./localStoragePlayerRosterStore";
import { createStorageProblems } from "./storageProblems";

const blocked = {
  getItem: () => null,
  setItem: () => {
    throw new Error("quota");
  },
} as unknown as Storage;

it("reports every save that the storage refuses", () => {
  const problems = createStorageProblems();
  const listener = vi.fn();
  const stop = problems.subscribe(listener);
  const roster = createLocalStoragePlayerRosterStore(blocked, problems.report);

  roster.write(["Anna"]);
  createLocalStoragePlayerGroupStore(blocked, roster, problems.report).write([]);
  createLocalStorageGameSettingsMemory(blocked, problems.report).write("key", 1);
  expect(listener).toHaveBeenCalledTimes(3);

  stop();
  roster.write([]);
  expect(listener).toHaveBeenCalledTimes(3);
});

it("keeps a failure from before anyone listened", () => {
  const problems = createStorageProblems();
  problems.report();
  const first = vi.fn();
  const second = vi.fn();

  problems.subscribe(first);
  problems.subscribe(second);

  expect(first).toHaveBeenCalledOnce();
  expect(second).not.toHaveBeenCalled();
});
