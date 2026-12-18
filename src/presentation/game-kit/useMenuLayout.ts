import { useIsDesktop } from "./desktopLayout";

/**
 * Which parts of a main menu are visible: at the PC (from 64 rem) the line-up and the settings side by side, on a phone
 * the line-up or, behind the settings button, the settings on their own. `active` is false while a game runs (then
 * neither is shown). `GameMenu` uses it; a game whose settings form has to stay mounted (Taboo reads it from the page)
 * uses it directly, so the rule is still only written once.
 */
export function useMenuLayout(settingsOpen: boolean, active = true) {
  const desktop = useIsDesktop();
  const split = desktop && active;
  const settingsOnItsOwn = !desktop && settingsOpen && active;
  return {
    desktop,
    lineupVisible: (desktop || !settingsOpen) && active,
    settingsOnItsOwn,
    settingsVisible: settingsOnItsOwn || split,
    split,
  };
}
