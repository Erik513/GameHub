import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RevealCard } from "./RevealCard";

function card(label: string, onToggle: () => void) {
  return (
    <RevealCard label={label} onToggle={onToggle} shown={false}>
      secret
    </RevealCard>
  );
}

/** An `animate` whose first half ends only when the test says so (jsdom has none of its own). */
function fakeAnimate() {
  let finish: () => void = () => undefined;
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: vi.fn(() => ({ cancel: vi.fn(), finished })),
  });
  return () =>
    act(async () => {
      finish();
      await finished;
    });
}

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
});

describe("turning a secret card", () => {
  it("changes its side only when the card stands on edge", async () => {
    const halfway = fakeAnimate();
    const toggle = vi.fn();
    render(card("Anna", toggle));
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button"));
    expect(toggle).not.toHaveBeenCalled();
    await halfway();
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it("does not open the next player's card with an overtaken turn", async () => {
    const halfway = fakeAnimate();
    const toggle = vi.fn();
    const view = render(card("Anna", toggle));
    fireEvent.click(screen.getByRole("button"));
    view.rerender(card("Ben", toggle));
    await halfway();
    expect(toggle).not.toHaveBeenCalled();
  });
});
