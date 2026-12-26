import { afterEach, expect, it, vi } from "vitest";
import { fadeToMenu, fadingToMenu } from "./fadeToMenu";

afterEach(() => {
  Reflect.deleteProperty(document, "startViewTransition");
});

it("leaves at once where the browser cannot fade", () => {
  const leave = vi.fn();
  fadeToMenu(leave);
  expect(leave).toHaveBeenCalledOnce();
});

it("leaves inside a fade, during which the cards do not slide", () => {
  const seen: boolean[] = [];
  Object.defineProperty(document, "startViewTransition", {
    configurable: true,
    value: (update: () => void) => update(),
  });
  fadeToMenu(() => seen.push(fadingToMenu()));
  expect(seen).toEqual([true]);
  expect(fadingToMenu()).toBe(false);
});
