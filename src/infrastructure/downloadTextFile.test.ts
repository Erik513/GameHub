import { afterEach, expect, it, vi } from "vitest";
import { downloadTextFile } from "./downloadTextFile";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("downloads the text under the given name and releases the address afterwards", async () => {
  vi.useFakeTimers();
  const created: Blob[] = [];
  const revoked: string[] = [];
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        created.push(blob);
        return "blob:file";
      },
      revokeObjectURL: (url: string) => revoked.push(url),
    }),
  );
  const names: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  downloadTextFile("cards.json", '{"a":1}');
  expect(names).toEqual(["cards.json"]);
  expect(await created[0]!.text()).toBe('{"a":1}');
  expect(created[0]!.type).toBe("application/json");
  expect(revoked).toEqual([]);
  vi.advanceTimersByTime(1000);
  expect(revoked).toEqual(["blob:file"]);
});
