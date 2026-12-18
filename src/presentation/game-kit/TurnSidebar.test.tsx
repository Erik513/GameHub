import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { TurnSidebar } from "./TurnSidebar";

it("lists the rows with their places, marks the active and the out teams and shows note and keys", () => {
  render(
    <TurnSidebar
      keys={["P: Pause"]}
      note="Target score: 15"
      rows={[
        { id: "a", place: "1.", name: "Red", value: "3", active: true },
        { id: "b", place: "2.", name: "Blue", value: "1", out: true },
      ]}
      title="Standing"
    />,
  );
  const panel = screen.getByRole("complementary", { name: "Standing" });
  const rows = within(panel).getAllByRole("listitem");
  expect(rows[0]).toHaveTextContent("1. Red");
  expect(rows[0]).toHaveAttribute("data-active", "true");
  expect(rows[1]).toHaveAttribute("data-out", "true");
  expect(within(panel).getByText("Target score: 15")).toBeInTheDocument();
  // The keys are decoration for the PC: they are not read.
  expect(within(panel).getByText("P: Pause").closest("ul")).toHaveAttribute("aria-hidden", "true");
});

it("shows no list of keys and no note when there are none", () => {
  render(<TurnSidebar rows={[{ id: "a", name: "Red", value: "0" }]} title="Points" />);
  expect(screen.getAllByRole("list")).toHaveLength(1);
});
