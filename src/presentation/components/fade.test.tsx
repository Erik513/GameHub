import { act, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Dialog } from "./Dialog";

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  document.body.replaceChildren();
});

const window_ = (open: boolean) => (
  <Dialog closeLabel="Close" onClose={() => undefined} open={open} title="Rules">
    <p>Text</p>
  </Dialog>
);

it("fades a window in, and a picture of it out after it closed", async () => {
  const moves: number[][] = [];
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: vi.fn((frames: { opacity?: number }[]) => {
      if (frames[0]?.opacity !== undefined) moves.push(frames.map((frame) => frame.opacity!));
      return { finished: new Promise(() => undefined) };
    }),
  });
  const { rerender } = render(window_(true));
  expect(moves).toEqual([[0, 1]]);

  await act(() => {
    rerender(window_(false));
    return Promise.resolve();
  });
  expect(moves).toEqual([
    [0, 1],
    [1, 0],
  ]);
  const picture = document.querySelector(".dialog-backdrop");
  expect(picture?.getAttribute("aria-hidden")).toBe("true");
  expect(picture?.querySelector("[id]")).toBeNull();
});
