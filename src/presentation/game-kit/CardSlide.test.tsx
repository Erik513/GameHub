import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CardSlide } from "./CardSlide";

const moves: string[] = [];

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  moves.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function fakeAnimations() {
  // A card with a margin of 16 pixels on a screen of 390.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(16, 0, 358, 500),
  );
  vi.stubGlobal("innerWidth", 390);
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: vi.fn(function (this: HTMLElement, frames: { translate: string }[]) {
      moves.push(`${this.textContent}: ${frames[0]?.translate} > ${frames[1]?.translate}`);
      return { finished: new Promise(() => undefined) };
    }),
  });
}

const card = (key: number) => (
  <CardSlide cardKey={key}>
    <p>Card {key}</p>
  </CardSlide>
);

it("pushes the old card out to the left, and to the right when going back", () => {
  fakeAnimations();
  const { rerender } = render(card(1));
  rerender(card(2));
  expect(moves).toEqual(["Card 1: 0px 0 > -374px 0", "Card 2: 374px 0 > 0px 0"]);
  moves.length = 0;
  rerender(card(1));
  expect(moves).toContain("Card 1: -374px 0 > 0px 0");
});

it("changes the card at once without animations", () => {
  const { rerender } = render(card(1));
  rerender(card(2));
  expect(screen.getByText("Card 2")).toBeInTheDocument();
  expect(screen.queryByText("Card 1")).not.toBeInTheDocument();
});
