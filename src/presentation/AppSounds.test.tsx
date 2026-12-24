import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { createGameHubI18n } from "../i18n";
import { App } from "./App";
import { FeedbackProvider } from "./game-kit";

describe("App sounds", () => {
  it("is heard when a game is opened and when it is left", async () => {
    const user = userEvent.setup();
    const player = {
      canVibrate: false,
      play: vi.fn(),
      ambience: vi.fn(),
      loop: vi.fn(),
      setVolume: vi.fn(),
      vibrate: vi.fn(),
    };
    const cues = () => player.play.mock.calls.map(([cue]) => cue as string);
    const i18n = await createGameHubI18n("en");
    window.location.hash = "";
    render(
      <I18nextProvider i18n={i18n}>
        <FeedbackProvider player={player}>
          <App cardLanguage="en" onCardLanguageChange={vi.fn()} />
        </FeedbackProvider>
      </I18nextProvider>,
    );
    expect(cues()).toEqual([]);

    await user.click(screen.getAllByRole("button", { name: "Play" })[0]!);
    expect(cues()).toEqual(["open"]);

    await user.click(screen.getByRole("button", { name: "Close game" }));
    await vi.waitFor(() => expect(cues()).toEqual(["open", "close"]));
  });
});
