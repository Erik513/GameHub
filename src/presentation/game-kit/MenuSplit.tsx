import type { ReactNode } from "react";

/**
 * The main menu at the PC: the line-up (with the start bar) on the left, the settings on the right, the start button
 * below both. The styles are `.kit-menu-split` in `kit-desktop.css`; a phone shows the settings as a view of their own
 * instead, so a game renders this only on the desktop layout (`useIsDesktop`).
 */
export function MenuSplit({
  lineup,
  settings,
}: {
  readonly lineup: ReactNode;
  readonly settings: ReactNode;
}) {
  return (
    <div className="kit-menu-split" data-split="true">
      {lineup}
      <div className="kit-menu-split__screen">{settings}</div>
    </div>
  );
}
