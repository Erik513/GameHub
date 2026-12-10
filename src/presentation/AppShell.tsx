import { useCallback, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { SupportedLanguage } from "../i18n";
import { BrandMark, Button, Dialog, Icon } from "./components";
import {
  GameChromeContext,
  GameRulesContext,
  type GameExit,
  type GameRulesAction,
} from "./GameChrome";
import { ActionRow, GameBar, PlayerRosterButton } from "./game-kit";
import type { AppRefreshResult } from "../infrastructure/appUpdate";
import { PullToRefresh } from "./PullToRefresh";
import { SettingsDialog } from "./SettingsDialog";
import { useSystemBack } from "./useSystemBack";

interface AppShellProps {
  children: ReactNode;
  gameTitle?: string | undefined;
  onCloseGame?: (() => void) | undefined;
  onLanguageChange: (language: SupportedLanguage) => void;
  /** Looks for a new version and reloads; without it pulling down does nothing. */
  onRefresh?: (() => Promise<AppRefreshResult>) | undefined;
}

export function AppShell({
  children,
  gameTitle,
  onCloseGame,
  onLanguageChange,
  onRefresh,
}: AppShellProps) {
  const { t } = useTranslation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [gameExits, setGameExits] = useState<readonly GameExit[]>([]);
  const registeredExits = useRef<GameExit[]>([]);
  const registerGameExit = useCallback((exit: GameExit | undefined, remove?: GameExit) => {
    if (exit) registeredExits.current = [...registeredExits.current, exit];
    else {
      registeredExits.current = remove
        ? registeredExits.current.filter((entry) => entry !== remove)
        : [];
    }
    setGameExits(registeredExits.current);
  }, []);
  // What the header shows: windows and sub pages that only catch the Back key keep the header as it is.
  const headerExit = [...gameExits].reverse().find((exit) => !exit.headerUnchanged);
  // A running game (no sub page): its bar takes the place of the header.
  const runningGame = headerExit && !headerExit.back ? headerExit : undefined;
  // The Back key of the system: it closes an open window first; in a sub page of a game it goes one
  // step back like the arrow in the header; in a running game it asks first, and a running round is
  // paused while the question is open. A second Back closes the question again.
  const [leaveAsked, setLeaveAsked] = useState(false);
  const pausedByQuestion = useRef(false);
  useSystemBack(gameExits.length > 0, () => {
    if (leaveAsked) {
      keepPlaying();
      return;
    }
    const top =
      [...gameExits].reverse().find((exit) => exit.window) ?? gameExits[gameExits.length - 1];
    if (!top) return;
    if (top.back) {
      top.run();
      return;
    }
    if (top.pause && !top.pause.paused) {
      top.pause.toggle();
      pausedByQuestion.current = true;
    }
    setLeaveAsked(true);
  });
  function keepPlaying() {
    setLeaveAsked(false);
    if (pausedByQuestion.current) runningGame?.pause?.toggle();
    pausedByQuestion.current = false;
  }
  function endGameNow() {
    setLeaveAsked(false);
    pausedByQuestion.current = false;
    runningGame?.run();
  }

  // The main menu of a game puts its rules into the header, where the GameHub has the players.
  const [rulesAction, setRulesAction] = useState<GameRulesAction>();
  const registerGameRules = useCallback(
    (action: GameRulesAction | undefined) => setRulesAction(action),
    [],
  );

  // The home button is the last button at the top right of the main menu of a game.
  const homeButton = onCloseGame ? (
    <Button
      aria-label={t("navigation.closeGame")}
      className="icon-button"
      title={t("navigation.closeGame")}
      variant="secondary"
      onClick={onCloseGame}
    >
      <svg aria-hidden="true" focusable="false" height="20" viewBox="0 0 24 24" width="20">
        <path
          d="M3 11.5 12 4l9 7.5M5.5 10v9.5h4.5v-6h4v6h4.5V10"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
      </svg>
    </Button>
  ) : null;

  return (
    <div className="app-shell">
      <GameChromeContext.Provider value={registerGameExit}>
        {onRefresh && <PullToRefresh enabled={!runningGame && !leaveAsked} onRefresh={onRefresh} />}
        {runningGame?.ownBar ? null : runningGame ? (
          <GameBar
            icon="cards"
            {...(rulesAction ? { onRules: rulesAction.open } : {})}
            // While a turn can be paused the game is ended from the pause card, not from the bar.
            {...(runningGame.pause ? {} : { onEnd: () => runningGame.run() })}
            status={runningGame.status ?? gameTitle ?? ""}
          >
            {runningGame.pause && (
              <Button
                aria-label={t(runningGame.pause.paused ? "navigation.resume" : "navigation.pause")}
                aria-pressed={runningGame.pause.paused}
                title={t(runningGame.pause.paused ? "navigation.resume" : "navigation.pause")}
                variant="secondary"
                onClick={runningGame.pause.toggle}
              >
                {runningGame.pause.paused ? (
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    height="20"
                    viewBox="0 0 24 24"
                    width="20"
                  >
                    <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    height="20"
                    viewBox="0 0 24 24"
                    width="20"
                  >
                    <path
                      d="M8 5v14M16 5v14"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="3"
                    />
                  </svg>
                )}
              </Button>
            )}
          </GameBar>
        ) : (
          <header className="site-header">
            {gameTitle ? (
              <p className="brand">
                <span>{gameTitle}</span>
              </p>
            ) : (
              <a className="brand" href="#/" aria-label="GameHub">
                <BrandMark />
                <span>GameHub</span>
              </a>
            )}
            <div className="site-header__actions">
              {headerExit?.back ? (
                <Button
                  aria-label={t("navigation.back")}
                  className="icon-button"
                  title={t("navigation.back")}
                  variant="secondary"
                  onClick={() => headerExit.run()}
                >
                  <Icon name="arrowLeft" />
                </Button>
              ) : (
                <>
                  {rulesAction ? (
                    <Button onClick={rulesAction.open} variant="secondary">
                      <Icon name="book" />
                      {t("kitSetup.rulesButton")}
                    </Button>
                  ) : gameTitle ? null : (
                    // The player list is managed in the GameHub only, never inside a game.
                    <PlayerRosterButton />
                  )}
                  <Button
                    aria-label={t("settings.open")}
                    className="icon-button"
                    title={t("settings.open")}
                    variant="secondary"
                    onClick={() => setSettingsOpen(true)}
                  >
                    <svg
                      aria-hidden="true"
                      focusable="false"
                      height="20"
                      viewBox="0 0 24 24"
                      width="20"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                      <path
                        d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="2"
                      />
                      <circle
                        cx="12"
                        cy="12"
                        r="6.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                    </svg>
                  </Button>
                  {homeButton}
                </>
              )}
            </div>
          </header>
        )}
        <GameRulesContext.Provider value={registerGameRules}>
          <main className="main-content">{children}</main>
        </GameRulesContext.Provider>
        <SettingsDialog
          onClose={() => setSettingsOpen(false)}
          onLanguageChange={onLanguageChange}
          open={settingsOpen}
        />
      </GameChromeContext.Provider>
      {/* Outside the provider: Back on the question is handled above. */}
      <Dialog
        closeLabel={t("settings.close")}
        description={t("navigation.leaveGameText")}
        onClose={keepPlaying}
        open={leaveAsked && runningGame !== undefined}
        title={t("navigation.leaveGameTitle")}
      >
        <ActionRow>
          <Button variant="success" onClick={keepPlaying}>
            {t("navigation.keepPlaying")}
          </Button>
          <Button variant="danger" onClick={endGameNow}>
            {t("navigation.exitGame")}
          </Button>
        </ActionRow>
      </Dialog>
    </div>
  );
}
