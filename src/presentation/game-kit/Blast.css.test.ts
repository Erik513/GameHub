import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("lets taps through the explosion, which stays in the page", () => {
  const css = readFileSync("src/presentation/styles/kit-feedback.css", "utf8");
  expect(css).toMatch(/\n\.kit-blast \{\s+pointer-events: none;/);
});
