import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardBack } from "./CardBack";

const back = (container: HTMLElement) => container.querySelector("svg")!;

describe("CardBack", () => {
  it("takes the room of its parent and a class of the game", () => {
    const { container } = render(<CardBack className="my-back" />);
    expect(back(container)).toHaveAttribute("width", "100%");
    expect(back(container)).toHaveAttribute("height", "100%");
    expect(back(container)).toHaveClass("my-back");
  });

  it("is a picture without text, hidden from screen readers", () => {
    const { container } = render(<CardBack />);
    expect(back(container)).toHaveAttribute("aria-hidden", "true");
    expect(container).toHaveTextContent("");
  });

  it("stands upright in the shape of a playing card, however its parent is shaped", () => {
    const { container } = render(<CardBack />);
    expect(back(container)).toHaveAttribute("viewBox", "0 0 200 280");
    expect(back(container)).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  });

  it("mirrors one drawn corner into the other three", () => {
    const { container } = render(<CardBack />);
    const corners = [...container.querySelectorAll("[data-corner]")];
    expect(corners.map((corner) => corner.getAttribute("transform"))).toEqual([
      null,
      "matrix(-1 0 0 1 200 0)",
      "matrix(1 0 0 -1 0 280)",
      "matrix(-1 0 0 -1 200 280)",
    ]);
    expect(new Set(corners.map((corner) => corner.innerHTML)).size).toBe(1);
  });

  it("gives every card its own dot pattern", () => {
    const { container } = render(
      <>
        <CardBack />
        <CardBack />
      </>,
    );
    const ids = [...container.querySelectorAll("pattern")].map((pattern) => pattern.id);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) {
      expect(container.querySelector(`rect[fill="url(#${id})"]`)).not.toBeNull();
    }
  });
});
