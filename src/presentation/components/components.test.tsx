import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";
import { Card } from "./Card";
import { ConfirmButton } from "./ConfirmButton";
import { Dialog } from "./Dialog";
import { EmptyState } from "./EmptyState";
import { Toast } from "./Toast";
import { useNotice } from "./useNotice";
import { TextField } from "./TextField";

describe("presentation components", () => {
  it("keeps the submit of a form in a window away from the form that holds the window", () => {
    const outer = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const inner = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={outer}>
        <Dialog closeLabel="Close" onClose={vi.fn()} open title="Players">
          <form aria-label="New group" onSubmit={inner}>
            <input aria-label="Name" />
          </form>
        </Dialog>
      </form>,
    );

    fireEvent.submit(screen.getByRole("form", { name: "New group" }));
    expect(inner).toHaveBeenCalledOnce();
    expect(outer).not.toHaveBeenCalled();
  });

  it("supports button activation and disabled states", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Start</Button>);

    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(onClick).toHaveBeenCalledOnce();

    rerender(<Button disabled>Start</Button>);
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("supports secondary button styling", () => {
    render(
      <Button className="custom-action" variant="secondary">
        Continue
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Continue" })).toHaveClass(
      "button--secondary",
      "custom-action",
    );
  });

  it("connects text field labels, hints and errors", () => {
    const { rerender } = render(<TextField label="Team name" hint="At least two characters" />);
    const input = screen.getByRole("textbox", { name: "Team name" });

    expect(input).toHaveAccessibleDescription("At least two characters");

    rerender(<TextField label="Team name" error="Required" />);
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("Required");
  });

  it("renders a text field without an optional description", () => {
    render(<TextField label="Player" />);

    expect(screen.getByRole("textbox", { name: "Player" })).not.toHaveAttribute("aria-describedby");
  });

  it("renders semantic card content", () => {
    render(<Card aria-label="Game preview">Taboo</Card>);
    expect(screen.getByRole("region", { name: "Game preview" })).toHaveTextContent("Taboo");
  });

  it("focuses and closes an open dialog with Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <Dialog closeLabel="Close" onClose={onClose} open title="Settings">
        Dialog content
      </Dialog>,
    );

    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("renders nothing while a dialog is closed", () => {
    render(
      <Dialog closeLabel="Close" onClose={vi.fn()} open={false} title="Settings">
        Dialog content
      </Dialog>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("describes a dialog and closes it from the backdrop", () => {
    const onClose = vi.fn();

    render(
      <Dialog
        closeLabel="Close"
        description="Change shared preferences"
        onClose={onClose}
        open
        title="Settings"
      >
        Dialog content
      </Dialog>,
    );

    expect(screen.getByRole("dialog", { name: "Settings" })).toHaveAccessibleDescription(
      "Change shared preferences",
    );
    fireEvent.mouseDown(screen.getByRole("presentation"));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shows a notification that disappears by itself", () => {
    vi.useFakeTimers();
    try {
      const onClose = vi.fn();
      const { rerender } = render(
        <Toast onClose={onClose} title="Games loaded" tone="success">
          The library is ready.
        </Toast>,
      );

      // It is announced politely and takes no place in the page.
      expect(screen.getByRole("status")).toHaveTextContent("Games loadedThe library is ready.");
      expect(document.body.querySelector("#gamehub-toasts")).toContainElement(
        screen.getByRole("status"),
      );
      act(() => void vi.advanceTimersByTime(4900));
      expect(screen.getByRole("status")).toBeInTheDocument();
      act(() => void vi.advanceTimersByTime(200));
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(onClose).toHaveBeenCalledOnce();

      // A new key shows the same message again.
      rerender(
        <Toast key="again" title="Games loaded" tone="success">
          The library is ready.
        </Toast>,
      );
      expect(screen.getByRole("status")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps a longer message visible longer because it takes longer to read", () => {
    vi.useFakeTimers();
    try {
      const longText = "x".repeat(130);
      render(<Toast tone="error">{longText}</Toast>);
      // A short message would be gone after 5 seconds; 130 characters stay 10.8 seconds.
      act(() => void vi.advanceTimersByTime(6000));
      expect(screen.getByRole("alert")).toBeInTheDocument();
      act(() => void vi.advanceTimersByTime(4700));
      expect(screen.getByRole("alert")).toBeInTheDocument();
      act(() => void vi.advanceTimersByTime(200));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("announces errors as alerts while preserving entered data", async () => {
    const user = userEvent.setup();
    render(
      <>
        <TextField label="Team name" />
        <Toast title="Could not save" tone="error">
          Try again.
        </Toast>
      </>,
    );

    const input = screen.getByRole("textbox", { name: "Team name" });
    await user.type(input, "Night Owls");

    expect(screen.getByRole("alert")).toHaveTextContent("Could not saveTry again.");
    expect(input).toHaveValue("Night Owls");
  });

  it("shows the same notice again for every call of notify", async () => {
    const user = userEvent.setup();
    function Demo() {
      const [notice, notify] = useNotice<string>();
      return (
        <>
          <button onClick={() => notify("Saved")}>Save</button>
          {notice && (
            <Toast key={notice.id} title="Card">
              {notice.value}
            </Toast>
          )}
        </>
      );
    }
    render(<Demo />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    // The second call replaces the first one, so there is still exactly one notification.
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("renders an empty state with an optional recovery action", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(
      <EmptyState
        action={<Button onClick={onClick}>Refresh</Button>}
        description="No games found"
        title="Empty"
      />,
    );

    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(onClick).toHaveBeenCalledOnce();

    rerender(<EmptyState description="No games found" title="Empty" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("ConfirmButton", () => {
  it("arms on the first press, confirms on the second and relaxes after a timeout", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    try {
      const onConfirm = vi.fn();
      render(
        <ConfirmButton armedLabel="Tap again" idleLabel="Delete" onConfirm={onConfirm}>
          x
        </ConfirmButton>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));
      expect(screen.getByRole("status")).toHaveTextContent("Tap again");
      fireEvent.click(screen.getByRole("button", { name: "Tap again" }));
      expect(onConfirm).not.toHaveBeenCalled();
      await act(() => vi.advanceTimersByTimeAsync(3500));
      expect(screen.getByRole("button", { name: "Delete" })).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));
      await act(() => vi.advanceTimersByTimeAsync(500));
      fireEvent.click(screen.getByRole("button", { name: "Tap again" }));
      expect(onConfirm).toHaveBeenCalledOnce();
      expect(screen.getByRole("button", { name: "Delete" })).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("ConfirmButton armed content", () => {
  it("keeps what it shows and only tells screen readers about the second tap", () => {
    render(
      <ConfirmButton armedLabel="Tap again to delete" idleLabel="Delete" onConfirm={vi.fn()}>
        x
      </ConfirmButton>,
    );
    expect(screen.queryByText("Tap again to delete")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    const armed = screen.getByRole("button", { name: "Tap again to delete" });
    expect(armed).toHaveTextContent("x");
    expect(armed).not.toHaveTextContent("Tap again");
    expect(armed).toHaveAttribute("data-armed", "true");
  });
});

describe("Dialog placement", () => {
  it("is attached to the page, not to the element that renders it", () => {
    const { container } = render(
      <div style={{ transform: "translateY(10px)" }}>
        <Dialog closeLabel="Close" onClose={() => undefined} open title="Title">
          <p>Content</p>
        </Dialog>
      </div>,
    );
    // A parent with a transform or a blur would move a fixed window; it must not contain it.
    expect(container.querySelector("[role='dialog']")).toBeNull();
    expect(
      screen.getByRole("dialog", { name: "Title" }).closest(".dialog-backdrop")?.parentElement,
    ).toBe(document.body);
  });
});
