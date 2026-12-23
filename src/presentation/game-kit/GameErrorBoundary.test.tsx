import { fireEvent, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { expect, it, vi } from "vitest";
import { createGameHubI18n } from "../../i18n";
import { GameErrorBoundary } from "./GameErrorBoundary";

it.each([
  ["en", "Try again"],
  ["de", "Erneut versuchen"],
] as const)(
  "shows the error instead of an empty screen and tries again in %s",
  async (language, retry) => {
    const i18n = await createGameHubI18n(language);
    // React logs the caught error; the test keeps the output clean.
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let broken = true;
    function Screen() {
      if (broken) throw new Error("boom");
      return <p>fine</p>;
    }
    render(
      <I18nextProvider i18n={i18n}>
        <GameErrorBoundary>
          <Screen />
        </GameErrorBoundary>
      </I18nextProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("boom");
    broken = false;
    fireEvent.click(screen.getByRole("button", { name: retry }));
    expect(screen.getByText("fine")).toBeInTheDocument();
    log.mockRestore();
  },
);
