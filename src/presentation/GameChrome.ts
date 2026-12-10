import { createContext, useContext, useEffect, useRef } from "react";

export interface GamePauseControl {
  readonly paused: boolean;
  readonly toggle: () => void;
}

export interface GameExit {
  /** Only the Back key of the system goes one step back (a sub page, a window); the header stays as it is. */
  readonly back?: boolean;
  /** An open window above everything: the Back key closes it first. */
  readonly window?: boolean;
  readonly run: () => void;
  /** The game is over, but its screen still belongs to it: the bar stays, nothing has to be asked any more. */
  readonly ended?: boolean;
  readonly pause?: GamePauseControl;
  /** Where the game stands, for the bar of the running game (the round …); without it the name of the game. */
  readonly status?: string;
  /** The game shows its own bar (made of the same block): the app shows no header while it runs. */
  readonly ownBar?: boolean;
}

/**
 * Registers a game action for the header. Several can be active at once (the settings of a game and
 * its card library above them): the last one counts, and when it is removed (`remove`) the one below
 * counts again. Without `remove`, `undefined` clears all.
 */
type RegisterGameExit = (exit: GameExit | undefined, remove?: GameExit) => void;

export const GameChromeContext = createContext<RegisterGameExit>(() => undefined);

interface PauseOptions {
  readonly paused: boolean;
  readonly onToggle: () => void;
}

/**
 * Lets a game tell the app shell that a game is in progress. While active, the shell hides the
 * hub navigation and settings and offers an "end game" action that returns to the game's main
 * window. A game can additionally expose a pause control (for example during a timed round).
 */
export function useGameExit(
  active: boolean,
  onExit: () => void,
  pause?: PauseOptions,
  options: {
    readonly status?: string;
    readonly ownBar?: boolean;
    readonly ended?: boolean;
  } = {},
) {
  const register = useContext(GameChromeContext);
  const latestExit = useRef(onExit);
  const latestToggle = useRef(pause?.onToggle);
  const hasPause = pause !== undefined;
  const paused = pause?.paused ?? false;
  const { status, ownBar = false, ended = false } = options;

  useEffect(() => {
    latestExit.current = onExit;
    latestToggle.current = pause?.onToggle;
  });

  useEffect(() => {
    if (!active) return;
    const entry: GameExit = {
      run: () => latestExit.current(),
      ...(hasPause ? { pause: { paused, toggle: () => latestToggle.current?.() } } : {}),
      ...(status === undefined ? {} : { status }),
      ...(ownBar ? { ownBar: true } : {}),
      ...(ended ? { ended: true } : {}),
    };
    register(entry);
    return () => register(undefined, entry);
  }, [active, ended, hasPause, ownBar, paused, register, status]);
}

/**
 * Lets a game show a sub page (its settings, its card library). While active, the Back key of the system calls
 * `onBack`; the header stays the same as in the main menu of the game.
 */
export function useGameBack(active: boolean, onBack: () => void) {
  const register = useContext(GameChromeContext);
  const latestBack = useRef(onBack);

  useEffect(() => {
    latestBack.current = onBack;
  });

  useEffect(() => {
    if (!active) return;
    const entry: GameExit = { back: true, run: () => latestBack.current() };
    register(entry);
    return () => register(undefined, entry);
  }, [active, register]);
}

/** Lets the Back key of the system close an open window before it does anything else. */
export function useBackClosesWindow(open: boolean, onClose: () => void) {
  const register = useContext(GameChromeContext);
  const latestClose = useRef(onClose);

  useEffect(() => {
    latestClose.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const entry: GameExit = {
      back: true,
      window: true,
      run: () => latestClose.current(),
    };
    register(entry);
    return () => register(undefined, entry);
  }, [open, register]);
}

/** The four screens every game is made of. */
export type GameScreen = "menu" | "setup" | "game" | "end";

/**
 * The flow of the screens, the same in every game. The game only tells which screen is shown and what "back" means
 * there; the header and the Back key of the system follow from it:
 * - main menu: the header with the rules and the way to the GameHub, the Back key leads to the GameHub;
 * - settings: the same header, the Back key leads to the main menu of the game, without asking;
 * - running game: the bar of the game with the rules and "End game", the Back key asks "End game?" first;
 * - end of the game: the same bar, nothing has to be asked any more.
 */
export function useGameScreen(
  screen: GameScreen,
  onBack: () => void,
  options: {
    readonly pause?: PauseOptions | undefined;
    readonly status?: string | undefined;
    readonly ownBar?: boolean;
  } = {},
) {
  const { pause, status, ownBar } = options;
  useGameExit(screen === "game" || screen === "end", onBack, pause, {
    ...(status === undefined ? {} : { status }),
    ...(ownBar ? { ownBar } : {}),
    ...(screen === "end" ? { ended: true } : {}),
  });
  useGameBack(screen === "setup", onBack);
}

/** What a game offers for the "Rules" button in the header of its main menu. */
export interface GameRulesAction {
  readonly open: () => void;
}

type RegisterGameRules = (action: GameRulesAction | undefined) => void;

export const GameRulesContext = createContext<RegisterGameRules>(() => undefined);

/**
 * Lets a game put a "Rules" button into the header of its main menu, in the place of the button
 * "Players" of the GameHub. While `active`, the button calls `onOpen`; the game shows the rules.
 */
export function useGameRulesButton(active: boolean, onOpen: () => void) {
  const register = useContext(GameRulesContext);
  const latestOpen = useRef(onOpen);

  useEffect(() => {
    latestOpen.current = onOpen;
  });

  useEffect(() => {
    if (!active) return;
    register({ open: () => latestOpen.current() });
    return () => register(undefined);
  }, [active, register]);
}
