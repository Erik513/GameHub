import { expect, it } from "vitest";
import { playedPrompts, type Prompt } from "./stateMachine";

const prompts: Prompt[] = ["a", "b", "c"].map((id) => ({
  id,
  kind: "category",
  language: "en",
  text: id,
}));

it("counts only the tasks of the running cycle of a type as played", () => {
  expect(playedPrompts(prompts, ["a", "b"])).toEqual(["a", "b"]);
  // The type is through: nothing of it counts any more, and the next cycle starts empty.
  expect(playedPrompts(prompts, ["a", "b", "c"])).toEqual([]);
  expect(playedPrompts(prompts, ["a", "b", "c", "b", "unknown"])).toEqual(["b"]);
});
