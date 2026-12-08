import { expect, it } from "vitest";
import { wordBombPromptsFor } from "../../app/wordBombGame";
import { taskParts } from "./taskParts";

it("splits a task into its kind and what it asks for", () => {
  expect(taskParts("Kategorie: Tiere")).toEqual({ lead: "Kategorie", value: "Tiere" });
  expect(taskParts("Reimt sich auf „Haus“")).toEqual({ lead: "Reimt sich auf", value: "Haus" });
  expect(taskParts("Opposite of “loud”")).toEqual({ lead: "Opposite of", value: "loud" });
  expect(taskParts("Something you can open")).toEqual({
    lead: null,
    value: "Something you can open",
  });
});

it.each(["de", "en"] as const)(
  "finds the kind of every task but the common traits (%s)",
  (lang) => {
    for (const prompt of wordBombPromptsFor(lang)) {
      expect(taskParts(prompt.text).lead === null, prompt.text).toBe(prompt.kind === "commonTrait");
    }
  },
);
