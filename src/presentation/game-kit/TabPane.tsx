import { useLayoutEffect, useRef, type ReactNode } from "react";

interface TabPaneProps {
  /** The content that scrolls. */
  readonly children: ReactNode;
  /** Controls below the content that never scroll away, for example the main action of the tab. */
  readonly footer?: ReactNode;
  /** Controls above the content that never scroll away, for example a switch or a back button. */
  readonly header?: ReactNode;
  /**
   * The content is a list of rows (`li`, also in two columns). A list that is longer than its room shows a whole
   * number of rows, so none is ever cut off at the bottom edge, and scrolling stops at whole rows. The room that
   * would be left below them is shared among the rows.
   */
  readonly wholeRows?: boolean;
}

/**
 * The content of a tab with fixed controls: the header and the footer stay in place, only the
 * content between them scrolls. Scrolling never hides a control.
 */
export function TabPane({ children, footer, header, wholeRows = false }: TabPaneProps) {
  const { body, pane } = useWholeRowsBody(wholeRows);
  useNoScrollbarForRounding(body);

  return (
    <div className="kit-pane" ref={pane}>
      {header && <div className="kit-pane__header">{header}</div>}
      <div className="kit-pane__body" data-whole-rows={wholeRows || undefined} ref={body}>
        {children}
      </div>
      {footer && <div className="kit-pane__footer">{footer}</div>}
    </div>
  );
}

/** At most this much (in pixels) the content may stand over the body without a scrollbar. */
const roundingTolerance = 2;

/**
 * No scrollbar for a content that only stands over by a rounding (a screen scaled to 125 %, a zoom): the body is marked
 * as snug and does not scroll; a content that really does not fit still scrolls.
 */
function useNoScrollbarForRounding(body: { readonly current: HTMLElement | null }) {
  useLayoutEffect(() => {
    const element = body.current;
    if (!element) return;
    function check() {
      if (!element) return;
      element.removeAttribute("data-snug");
      const over = element.scrollHeight - element.clientHeight;
      if (over > 0 && over <= roundingTolerance) element.setAttribute("data-snug", "true");
      // The scrollbar takes room inside the body; the padding gives back that much, so the rows end at the
      // same edge as the controls above them (the CSS reads `--pane-scrollbar`).
      element.style.setProperty(
        "--pane-scrollbar",
        `${Math.max(0, element.offsetWidth - element.clientWidth)}px`,
      );
    }
    check();
    if (typeof ResizeObserver === "undefined") return;
    // The room changes with the window, the content with what it shows.
    const observer = new ResizeObserver(check);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  });
}

/**
 * Cuts a long list at whole rows and makes its rows a little higher, so that they fill the room exactly: it is
 * measured as it is, then every row gets its share of what would be left. It is calculated again when the pane is
 * resized and when the number of rows changes. Without a layout (tests) nothing is changed.
 */
function useWholeRowsBody(enabled: boolean) {
  const pane = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = body.current;
    const outer = pane.current;
    if (!enabled || !element || !outer) return;

    function fit() {
      if (!element) return;
      element.style.maxHeight = "";
      const list = element.querySelector("ul, ol");
      const rows = [...(list?.children ?? [])] as HTMLElement[];
      for (const row of rows) row.style.minHeight = "";
      const items = rows.map((row) => row.getBoundingClientRect());
      const room = element.clientHeight;
      // No layout, no list or no room: nothing to calculate.
      if (!list || !items[0] || items[0].height <= 0 || room <= 0) return;
      // Where the rows end, counted from the top of the scrolled content; also right for a list in two
      // columns and for rows of different heights.
      const top = element.getBoundingClientRect().top - element.scrollTop;
      const ends = items.map((item) => item.bottom - top);
      // A short list needs no limit; a long one is cut at whole rows.
      if (Math.max(...ends) <= room) return;
      const whole = ends.filter((end) => end <= room);
      const last = whole.length > 0 ? Math.max(...whole) : ends[0]!;
      // Items side by side end at the same place and are one row.
      const visible = new Set(whole.map(Math.round)).size;
      // Rounded down, so the last row never stands over by a fraction of a pixel.
      const share = visible > 0 ? Math.floor(((room - last) / visible) * 100) / 100 : 0;
      if (share > 0)
        rows.forEach((row, index) => {
          row.style.minHeight = `${items[index]!.height + share}px`;
        });
      element.style.maxHeight = `${last + share * visible}px`;
    }

    fit();
    // Without a ResizeObserver (tests) the height is calculated once.
    if (typeof ResizeObserver === "undefined") return;
    // The room changes with the window; the number of rows changes with the list (the list is observed, too).
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    const list = element.querySelector("ul, ol");
    if (list) observer.observe(list);
    return () => observer.disconnect();
  });
  return { body, pane };
}
