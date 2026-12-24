import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FeedbackPlayer } from "../../business/shared/feedback";
import { gameHubI18n } from "../../i18n";
import { SettingsDialog } from "../SettingsDialog";
import { Blast } from "./Blast";
import { useFeedback, useOpenGame } from "./FeedbackContext";
import { FeedbackProvider } from "./FeedbackProvider";
import { GameBar } from "./GameBar";
import { RevealCard } from "./RevealCard";
import { ScoreScreen } from "./ScoreScreen";
import { TimerHud } from "./TimerHud";
import { useCountdown } from "./useCountdown";
import { monotonicNow } from "../monotonicClock";

function fakePlayer() {
  return {
    canVibrate: true,
    play: vi.fn<FeedbackPlayer["play"]>(),
    ambience: vi.fn(),
    loop: vi.fn(),
    setVolume: vi.fn<FeedbackPlayer["setVolume"]>(),
    vibrate: vi.fn<FeedbackPlayer["vibrate"]>(),
  };
}

function show(player: FeedbackPlayer, children: React.ReactNode) {
  return render(
    <I18nextProvider i18n={gameHubI18n}>
      <FeedbackProvider player={player}>{children}</FeedbackProvider>
    </I18nextProvider>,
  );
}

const cuesOf = (player: ReturnType<typeof fakePlayer>) => player.play.mock.calls.map(([c]) => c);

afterEach(async () => {
  vi.useRealTimers();
  await gameHubI18n.changeLanguage("en");
});

describe("sound of the app", () => {
  it.each([
    ["en", "Settings", "Mute sound", "Turn sound on"],
    ["de", "Einstellungen", "Ton ausschalten", "Ton einschalten"],
  ])("is muted and brought back in the game bar (%s)", async (language, settings, off, on) => {
    await gameHubI18n.changeLanguage(language);
    const player = fakePlayer();
    show(player, <GameBar status="x" />);
    await userEvent.click(screen.getByRole("button", { name: settings }));
    await userEvent.click(screen.getByRole("button", { name: off }));
    expect(player.setVolume).toHaveBeenLastCalledWith(0);
    await userEvent.click(screen.getByRole("button", { name: on }));
    expect(player.setVolume).toHaveBeenLastCalledWith(0.7 ** 1.5);
  });

  it("mutes only the open game and remembers it", async () => {
    const player = fakePlayer();
    function Game({ id }: { readonly id: string }) {
      useOpenGame(id);
      return <GameBar status="x" />;
    }
    function Switcher() {
      const [id, setId] = useState("first");
      const { volume } = useFeedback();
      return (
        <>
          <Game id={id} />
          <button onClick={() => setId(id === "first" ? "second" : "first")}>other</button>
          <output data-testid="volume">{volume}</output>
        </>
      );
    }
    show(player, <Switcher />);
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    await userEvent.click(screen.getByRole("button", { name: "Mute sound" }));
    expect(player.setVolume).toHaveBeenLastCalledWith(0);
    // The volume of the app stays as it is.
    expect(screen.getByTestId("volume")).toHaveTextContent("7");

    await userEvent.click(screen.getByRole("button", { name: "other" }));
    expect(player.setVolume).toHaveBeenLastCalledWith(0.7 ** 1.5);
    expect(screen.getByRole("button", { name: "Mute sound" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "other" }));
    expect(player.setVolume).toHaveBeenLastCalledWith(0);
    await userEvent.click(screen.getByRole("button", { name: "Turn sound on" }));
    expect(player.setVolume).toHaveBeenLastCalledWith(0.7 ** 1.5);
  });

  it("has no switch without a player", () => {
    render(
      <I18nextProvider i18n={gameHubI18n}>
        <GameBar status="x" />
      </I18nextProvider>,
    );
    expect(screen.queryByRole("button", { name: "Settings" })).not.toBeInTheDocument();
  });

  it("is set with a slider in the settings, next to vibration", async () => {
    const player = fakePlayer();
    show(
      player,
      <>
        <SettingsDialog onClose={vi.fn()} onLanguageChange={vi.fn()} open />
        <GameBar status="x" />
      </>,
    );
    const slider = screen.getByRole("slider", { name: "Volume" });
    fireEvent.change(slider, { target: { value: "10" } });
    fireEvent.pointerUp(slider);
    expect(player.setVolume).toHaveBeenLastCalledWith(1);
    expect(cuesOf(player)).toContain("correct");
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Vibration" })).toBeInTheDocument();

    // Dragged down to nothing: the speaker brings back the last volume that was let go.
    fireEvent.change(slider, { target: { value: "1" } });
    fireEvent.change(slider, { target: { value: "0" } });
    fireEvent.pointerUp(slider);
    await userEvent.click(screen.getByRole("button", { name: "Turn sound on" }));
    expect(player.setVolume).toHaveBeenLastCalledWith(1);
  });

  it("greys the slider while the sound is off and switches it on with a tap on it", async () => {
    const player = fakePlayer();
    show(player, <SettingsDialog onClose={vi.fn()} onLanguageChange={vi.fn()} open />);
    const slider = screen.getByRole("slider", { name: "Volume" });
    await userEvent.click(screen.getByRole("button", { name: "Mute sound" }));
    expect(player.setVolume).toHaveBeenLastCalledWith(0);
    // The slider keeps its place.
    expect(slider).toHaveValue("7");
    expect(slider).toBeDisabled();
    await userEvent.click(document.querySelector(".kit-volume__wake")!);
    expect(player.setVolume).toHaveBeenLastCalledWith(0.7 ** 1.5);
    expect(slider).toBeEnabled();
  });

  it("warns in the last seconds and tells when the time is up", () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance", "Date"] });
    const player = fakePlayer();
    function Clock() {
      const [deadline] = useState(() => monotonicNow() + 7000);
      useCountdown({ deadline, durationMs: 7000, onElapsed: () => undefined, paused: false });
      return null;
    }
    show(player, <Clock />);
    act(() => void vi.advanceTimersByTime(8000));
    expect(cuesOf(player).filter((cue) => cue === "warning")).toHaveLength(5);
    expect(cuesOf(player).at(-1)).toBe("timeUp");
    expect(player.vibrate).toHaveBeenCalled();
  });

  it("sounds when a turn begins, a card turns and an explosion happens", async () => {
    const player = fakePlayer();
    const toggle = vi.fn();
    show(
      player,
      <>
        <TimerHud fraction={1} remainingSeconds={3} time="3" timerLabel="t" title="A" />
        <RevealCard label="Ann" onToggle={toggle} shown={false}>
          x
        </RevealCard>
        <Blast />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "x" }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    expect(cuesOf(player)).toEqual(expect.arrayContaining(["turn", "flip", "explosion"]));
    expect(toggle).toHaveBeenCalled();
  });

  it("plays the fanfare as soon as the winner shows", async () => {
    const player = fakePlayer();
    show(
      player,
      <ScoreScreen actions={null} ariaLabel="end" celebrate winner={{ label: "W", names: "A" }} />,
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    expect(player.play).toHaveBeenCalledWith("win", undefined);
  });
});
