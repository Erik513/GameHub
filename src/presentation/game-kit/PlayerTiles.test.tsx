import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FileImportInput } from "./FileImportInput";
import { PlayerTiles } from "./PlayerTiles";

it("chooses a player and takes the choice back with a second tap", () => {
  const onChoose = vi.fn();
  const { rerender } = render(<PlayerTiles chosen="" names={["Ada", "Ben"]} onChoose={onChoose} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Ben" }));
  expect(onChoose).toHaveBeenLastCalledWith("Ben");
  rerender(<PlayerTiles chosen="Ben" names={["Ada", "Ben"]} onChoose={onChoose} />);
  expect(screen.getByRole("checkbox", { name: "Ben" })).toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: "Ben" }));
  expect(onChoose).toHaveBeenLastCalledWith("");
});

it("hands over the chosen file and empties the chooser", () => {
  const onFile = vi.fn();
  render(<FileImportInput label="Import" onFile={onFile} />);
  const file = new File(["{}"], "cards.json", { type: "application/json" });
  fireEvent.change(screen.getByLabelText("Import"), { target: { files: [file] } });
  expect(onFile).toHaveBeenCalledWith(file);
  fireEvent.change(screen.getByLabelText("Import"), { target: { files: [] } });
  expect(onFile).toHaveBeenCalledTimes(1);
});
