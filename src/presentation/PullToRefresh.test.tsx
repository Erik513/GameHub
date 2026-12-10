import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { expect, it, vi } from "vitest";
import { createGameHubI18n } from "../i18n";
import type { AppRefreshResult } from "../infrastructure/appUpdate";
import { AppShell } from "./AppShell";
import { PullToRefresh } from "./PullToRefresh";

async function setup(
  enabled = true,
  result: AppRefreshResult = "reloading",
  language: "en" | "de" = "en",
) {
  const onRefresh = vi.fn(() => Promise.resolve(result));
  const i18n = await createGameHubI18n(language);
  const view = render(
    <I18nextProvider i18n={i18n}>
      <PullToRefresh enabled={enabled} onRefresh={onRefresh} />
      <main>
        <button type="button">Hub</button>
        <dialog open>
          <button type="button">In dialog</button>
        </dialog>
      </main>
    </I18nextProvider>,
  );
  return { onRefresh, ...view };
}

const touch = (y: number) => ({ touches: [{ clientY: y }] });
const pullBy = (target: Element, distance: number) => {
  fireEvent.touchStart(target, touch(0));
  fireEvent.touchMove(target, touch(distance));
};
const indicator = (container: HTMLElement) => container.querySelector(".pull-refresh")!;

it.each([
  ["en", "Pull to refresh", "Let go to refresh", "Refreshing…"],
  ["de", "Zum Aktualisieren ziehen", "Loslassen zum Aktualisieren", "Wird aktualisiert…"],
] as const)(
  "shows how far it is pulled and refreshes when let go (%s)",
  async (language, pull, release, loading) => {
    const { onRefresh, container } = await setup(true, "reloading", language);
    const hub = screen.getAllByRole("button")[0]!;
    expect(indicator(container)).not.toHaveClass("pull-refresh--visible");
    pullBy(hub, 60);
    expect(indicator(container)).toHaveClass("pull-refresh--visible");
    expect(indicator(container)).toHaveTextContent(pull);
    fireEvent.touchMove(hub, touch(160));
    expect(indicator(container)).toHaveClass("pull-refresh--ready");
    expect(indicator(container)).toHaveTextContent(release);
    fireEvent.touchEnd(hub);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(indicator(container)).toHaveTextContent(loading);
    // While it refreshes, another pull does nothing.
    pullBy(hub, 300);
    fireEvent.touchEnd(hub);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  },
);

it("does nothing for a short pull, a pull upwards or when switched off", async () => {
  const { onRefresh, container, rerender } = await setup();
  const hub = screen.getAllByRole("button")[0]!;
  pullBy(hub, 80);
  fireEvent.touchEnd(hub);
  fireEvent.touchStart(hub, touch(100));
  fireEvent.touchMove(hub, touch(0));
  expect(indicator(container)).not.toHaveClass("pull-refresh--visible");
  fireEvent.touchEnd(hub);
  fireEvent.touchStart(hub, { touches: [{ clientY: 0 }, { clientY: 5 }] });
  fireEvent.touchMove(hub, touch(300));
  fireEvent.touchEnd(hub);
  expect(onRefresh).not.toHaveBeenCalled();
  rerender(<div />);
  expect(container.querySelector(".pull-refresh")).toBeNull();
});

it("stays off when switched off and inside a dialog", async () => {
  const off = await setup(false);
  pullBy(screen.getAllByRole("button")[0]!, 300);
  fireEvent.touchEnd(screen.getAllByRole("button")[0]!);
  expect(off.onRefresh).not.toHaveBeenCalled();
  off.unmount();
  const on = await setup();
  const inDialog = screen.getByRole("button", { name: "In dialog", hidden: true });
  pullBy(inDialog, 300);
  fireEvent.touchEnd(inDialog);
  expect(on.onRefresh).not.toHaveBeenCalled();
});

it.each([
  ["on the game selection", undefined, 1],
  ["inside a game", "Taboo", 0],
] as const)("works only on the game selection (%s)", async (_, gameTitle, calls) => {
  const onRefresh = vi.fn(() => Promise.resolve<AppRefreshResult>("reloading"));
  const i18n = await createGameHubI18n("en");
  render(
    <I18nextProvider i18n={i18n}>
      <AppShell gameTitle={gameTitle} onLanguageChange={vi.fn()} onRefresh={onRefresh}>
        <button type="button">Page</button>
      </AppShell>
    </I18nextProvider>,
  );
  const page = screen.getByRole("button", { name: "Page" });
  pullBy(page, 300);
  fireEvent.touchEnd(page);
  expect(onRefresh).toHaveBeenCalledTimes(calls);
  await act(async () => {
    await Promise.resolve();
  });
});

it("does not pull when the page is scrolled down", async () => {
  const { onRefresh } = await setup();
  const main = screen.getAllByRole("button")[0]!.parentElement!;
  main.scrollTop = 40;
  pullBy(screen.getAllByRole("button")[0]!, 300);
  fireEvent.touchEnd(screen.getAllByRole("button")[0]!);
  expect(onRefresh).not.toHaveBeenCalled();
});

it("says there is no connection for a moment and then can be pulled again", async () => {
  vi.useFakeTimers();
  try {
    const { onRefresh, container } = await setup(true, "offline");
    const hub = screen.getAllByRole("button")[0]!;
    pullBy(hub, 300);
    fireEvent.touchEnd(hub);
    await act(async () => {
      await Promise.resolve();
    });
    expect(indicator(container)).toHaveTextContent("No connection");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(indicator(container)).not.toHaveClass("pull-refresh--visible");
    pullBy(hub, 300);
    fireEvent.touchEnd(hub);
    expect(onRefresh).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});

it("recovers when the refresh itself fails", async () => {
  const onRefresh = vi.fn(() => Promise.reject(new Error("boom")));
  const i18n = await createGameHubI18n("en");
  const { container } = render(
    <I18nextProvider i18n={i18n}>
      <PullToRefresh enabled onRefresh={onRefresh} />
      <button type="button">Hub</button>
    </I18nextProvider>,
  );
  const hub = screen.getByRole("button");
  pullBy(hub, 300);
  fireEvent.touchEnd(hub);
  await act(async () => {
    await Promise.resolve();
  });
  expect(container.querySelector(".pull-refresh")).not.toHaveClass("pull-refresh--visible");
  fireEvent.touchCancel(hub);
});
