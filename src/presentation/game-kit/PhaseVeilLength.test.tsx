import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PhaseVeil } from "./PhaseVeil";

afterEach(() => vi.useRealTimers());

it.each([
  ["day", undefined, 8000],
  ["night", undefined, 9000],
  ["night", "Everybody closes their eyes", 12000],
] as const)("stays for its time (%s, %s)", async (time, announcement, milliseconds) => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  render(<PhaseVeil announcement={announcement} onDone={onDone} time={time} />);
  if (announcement) expect(screen.getByText(announcement)).toBeTruthy();
  await act(() => vi.advanceTimersByTimeAsync(milliseconds - 1));
  expect(onDone).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(onDone).toHaveBeenCalledOnce();
});
