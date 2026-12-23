import { describe, expect, it } from "vitest";
import { openImposterWords, rememberImposterWord } from "./playedWords";

const pool = ["a", "b", "c"];

describe("played Imposter words", () => {
  it("draws only words that were not played", () => {
    expect(openImposterWords(pool, ["b"])).toEqual(["a", "c"]);
  });

  it("starts again after the last word, but not with the word just played", () => {
    expect(openImposterWords(pool, ["a", "b", "c"])).toEqual(["a", "b"]);
    expect(openImposterWords(["a"], ["a"])).toEqual(["a"]);
  });

  it("remembers a word and clears only the finished pool", () => {
    expect(rememberImposterWord(pool, ["x", "a"], "b")).toEqual(["x", "a", "b"]);
    expect(rememberImposterWord(pool, ["x", "a", "b", "c"], "a")).toEqual(["x", "a"]);
  });
});
