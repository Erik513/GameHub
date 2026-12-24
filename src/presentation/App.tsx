import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScreenWakeLock } from "../business/shared/screenWakeLock";
import {
  findGameByRoute,
  gameCatalog,
  isGameOpenable,
  type GameModuleDescriptor,
} from "../app/gameCatalog";
import { homeRoute, parseHashRoute } from "../app/hashRoute";
import type { SupportedLanguage } from "../i18n";
import type { AppRefreshResult } from "../infrastructure/appUpdate";
import { AppShell } from "./AppShell";
import { GamePreviewPage } from "./GamePreviewPage";
import { ensureHubBelow, pushGameEntry, returnToHub } from "./useSystemBack";
import { GameSelectionPage } from "./GameSelectionPage";
import { GameErrorBoundary, useFeedback, useOpenGame } from "./game-kit";
import type { GameModule } from "./gameModule";

interface AppProps {
  /** Playable games; catalog entries without a module stay unavailable. */
  modules?: readonly GameModule[];
  cardLanguage: SupportedLanguage;
  onCardLanguageChange: (language: SupportedLanguage) => void;
  onLanguageChange?: (language: SupportedLanguage) => void;
  onRefresh?: () => Promise<AppRefreshResult>;
  screenWakeLock?: ScreenWakeLock;
}

export function App({
  cardLanguage,
  onCardLanguageChange,
  onLanguageChange,
  onRefresh,
  screenWakeLock,
  modules = [],
}: AppProps) {
  const { t } = useTranslation();
  const [currentRoute, setCurrentRoute] = useState(() => parseHashRoute(window.location.hash));
  const selectedGame = findGameByRoute(currentRoute);
  const GameScreen = modules.find((module) => module.id === selectedGame?.id)?.Screen;

  // A game keeps its own mute.
  const openGameId = selectedGame && isGameOpenable(selectedGame) ? selectedGame.id : null;
  useOpenGame(openGameId);

  // Leaving a game is heard, on every way back to the hub, the Back key of the system included.
  const { play } = useFeedback();
  const previousGameId = useRef(openGameId);
  useEffect(() => {
    const left = previousGameId.current !== null && openGameId === null;
    previousGameId.current = openGameId;
    if (!left) return;
    // As a task of its own: the mute of the game that was left is lifted first.
    const timer = window.setTimeout(() => play("close"), 0);
    return () => window.clearTimeout(timer);
  }, [openGameId, play]);

  useEffect(() => {
    function handleHashChange() {
      setCurrentRoute(parseHashRoute(window.location.hash));
    }

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Only when the app is loaded: a game opened by a link gets the hub below it in the history.
  useEffect(() => {
    const timer = setTimeout(() => ensureHubBelow(parseHashRoute(window.location.hash)), 0);
    return () => clearTimeout(timer);
  }, []);

  function handleGameSelection(game: GameModuleDescriptor) {
    if (isGameOpenable(game)) {
      pushGameEntry(game.route);
      setCurrentRoute(game.route);
    }
  }

  return (
    <AppShell
      gameTitle={
        selectedGame && isGameOpenable(selectedGame)
          ? t(`games.${selectedGame.translationKey}.title`)
          : undefined
      }
      onCloseGame={
        selectedGame && isGameOpenable(selectedGame)
          ? () => {
              returnToHub();
              setCurrentRoute(homeRoute);
            }
          : undefined
      }
      onLanguageChange={(language) => onLanguageChange?.(language)}
      onRefresh={onRefresh}
      screenWakeLock={screenWakeLock}
    >
      {/* A new route starts without the error of the old one. */}
      <GameErrorBoundary key={currentRoute}>
        {selectedGame && isGameOpenable(selectedGame) ? (
          <GamePreviewPage game={selectedGame}>
            {GameScreen && (
              <GameScreen cardLanguage={cardLanguage} onCardLanguageChange={onCardLanguageChange} />
            )}
          </GamePreviewPage>
        ) : (
          <GameSelectionPage games={gameCatalog} onSelect={handleGameSelection} />
        )}
      </GameErrorBoundary>
    </AppShell>
  );
}
