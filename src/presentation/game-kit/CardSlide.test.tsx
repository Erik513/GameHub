import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { CardSlide } from "./CardSlide";
import { FeedbackProvider } from "./FeedbackProvider";
import { StepNav } from "./StepNav";

const moves: string[] = [];

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  moves.length = 0;
  // A card that has left stays in the page as long as its movement runs, which never ends here.
  document.body.replaceChildren();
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
  moves.length = 0;
  rerender(card(2));
  expect(moves).toEqual(["Card 1: 0px 0 > -374px 0", "Card 2: 374px 0 > 0px 0"]);
  moves.length = 0;
  rerender(card(1));
  expect(moves).toContain("Card 1: -374px 0 > 0px 0");
});

it("comes in when its view opens and leaves the screen when the view closes", async () => {
  fakeAnimations();
  const { unmount } = render(card(1));
  expect(moves).toEqual(["Card 1: 374px 0 > 0px 0"]);
  moves.length = 0;
  unmount();
  await Promise.resolve();
  expect(moves).toEqual(["Card 1: 0px 0 > -374px 0"]);
});

it("stays put at the end where something else closes the view", async () => {
  fakeAnimations();
  const { unmount } = render(
    <CardSlide cardKey={1} leaves={false}>
      <p>Card 1</p>
    </CardSlide>,
  );
  moves.length = 0;
  unmount();
  await Promise.resolve();
  expect(moves).toEqual([]);
});

it("swipes audibly only where asked to", () => {
  fakeAnimations();
  const player = {
    canVibrate: false,
    play: vi.fn(),
    ambience: vi.fn(),
    loop: vi.fn(),
    setVolume: vi.fn(),
    vibrate: vi.fn(),
  };
  const view = (audible: boolean, key: number) => (
    <FeedbackProvider player={player}>
      <CardSlide audible={audible} cardKey={key}>
        <p>Card {key}</p>
      </CardSlide>
    </FeedbackProvider>
  );
  const { rerender } = render(view(false, 1));
  rerender(view(false, 2));
  expect(player.play).not.toHaveBeenCalled();
  rerender(view(true, 3));
  expect(player.play.mock.calls.map(([cue]) => cue as string)).toEqual(["swipe"]);
});

it("moves the other way round after the back button", async () => {
  fakeAnimations();
  const nothing = () => undefined;
  function Flow() {
    const [card, setCard] = useState(true);
    return (
      <>
        {card && (
          <CardSlide cardKey="a">
            <p>Card</p>
          </CardSlide>
        )}
        <StepNav
          back={{ label: "back", onClick: () => setCard(!card) }}
          next={{ label: "next", onClick: nothing }}
        />
      </>
    );
  }
  render(<Flow />);
  // Where each movement starts and ends; positive is right of the card's place.
  const travelled = () =>
    moves.splice(0).map((move) => {
      const [from = 0, to = 0] = (move.match(/-?\d+(?=px)/g) ?? []).map(Number);
      return Math.sign(from - to);
    });
  travelled();

  await act(() => {
    fireEvent.click(screen.getByRole("button", { name: "back" }));
    return Promise.resolve();
  });
  // The card leaves to the right.
  expect(travelled()).toEqual([-1]);
  await act(() => {
    fireEvent.click(screen.getByRole("button", { name: "back" }));
    return Promise.resolve();
  });
  // And comes back from the left.
  expect(travelled()).toEqual([-1]);
});

it("turns the old card over, its back showing, where the cards lie as a pile", () => {
  fakeAnimations();
  const turned = (key: number) => (
    <CardSlide cardKey={key} turns>
      <p>Card {key}</p>
    </CardSlide>
  );
  const { rerender } = render(turned(1));
  moves.length = 0;
  rerender(turned(2));

  // Only the leaf moves; the next card lies under it.
  expect(moves).toHaveLength(1);
  const leaf = document.querySelector(".kit-card-turn__leaf");
  expect(leaf?.querySelector(".kit-card-turn__front")).toHaveTextContent("Card 1");
  expect(leaf?.querySelector(".kit-card-turn__back svg")).not.toBeNull();
  expect(document.querySelector(".kit-card-turn")).toHaveAttribute("aria-hidden", "true");
  expect(screen.getByText("Card 2")).toBeInTheDocument();
});

it("changes the card at once without animations", () => {
  const { rerender } = render(card(1));
  rerender(card(2));
  expect(screen.getByText("Card 2")).toBeInTheDocument();
  expect(screen.queryByText("Card 1")).not.toBeInTheDocument();
});
