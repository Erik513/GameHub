import { useState, type ReactNode } from "react";
import { useGameBack } from "../GameChrome";
import { MenuSplit } from "./MenuSplit";
import { useMenuLayout } from "./useMenuLayout";

/**
 * The main menu of a game, the same in every game: at the PC (from 64 rem) the line-up and the settings stand side by
 * side with the start button below both; on a phone the settings are a view of their own behind the settings button,
 * and the Back key leads from them to the menu. The game only says what its line-up and its settings look like; the
 * choice of the layout, the Back key and the view state live here, so a change reaches every game at once.
 */
export function GameMenu({
  lineup,
  settings,
  view,
}: {
  /** The line-up; `openSettings` belongs to the settings button (not used at the PC). */
  readonly lineup: (openSettings: () => void) => ReactNode;
  /** The settings; `done` leads back to the menu (not used at the PC). */
  readonly settings: (done: () => void) => ReactNode;
  /**
   * Only for a game that covers the menu with another view (Imposter: the own cards) and wants the settings back
   * afterwards: it keeps the state of the settings view, so the menu can be taken apart and built again.
   */
  readonly view?: { readonly open: boolean; readonly onChange: (open: boolean) => void };
}) {
  const [own, setOwn] = useState(false);
  const configuring = view?.open ?? own;
  const setConfiguring = view?.onChange ?? setOwn;
  const done = () => setConfiguring(false);
  const layout = useMenuLayout(configuring);
  useGameBack(layout.settingsOnItsOwn, done);
  if (layout.split) return <MenuSplit lineup={lineup(noop)} settings={settings(noop)} />;
  return layout.settingsOnItsOwn ? settings(done) : lineup(() => setConfiguring(true));
}

function noop() {
  /* The PC shows both at once, so nothing has to be opened or closed. */
}
