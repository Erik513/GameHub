import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CardSlide } from "./CardSlide";

const moves: string[] = [];

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  moves.length = 0;
});

function fakeAnimations() {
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
  expect(moves).toEqual(["Card 1: 0% 0 > -105% 0", "Card 2: 105% 0 > 0% 0"]);
  moves.length = 0;
  rerender(card(1));
  expect(moves).toContain("Card 1: -105% 0 > 0% 0");
});

it("changes the card at once without animations", () => {
  const { rerender } = render(card(1));
  rerender(card(2));
  expect(screen.getByText("Card 2")).toBeInTheDocument();
  expect(screen.queryByText("Card 1")).not.toBeInTheDocument();
});
