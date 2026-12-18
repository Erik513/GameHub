import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { TabooCard, ValidationIssue } from "../../business/games/taboo/model";
import {
  availableCategories,
  builtInCategories,
  customCategoryIds,
  type TabooCategoryInfo,
} from "../../business/games/taboo/categories";
import type { LineupIssue } from "../../business/shared/lineup";
import { parseSavedTeamSetup } from "../../business/shared/savedTeamSetup";
import { initialTeamSetup } from "../../business/shared/teamSetup";
import type { SupportedLanguage } from "../../i18n";
import { pantomimeCards, pantomimeCategories } from "../../data/tabooPantomimeCards";
import { useNotice } from "../components";
import { useGameScreen, type GameScreen } from "../GameChrome";
import { focusIsLost, useIsDesktop, usePersistentState } from "../game-kit";
import { TabooClassicScreens } from "./TabooClassicScreens";
import { TabooLineup } from "./TabooLineup";
import { usePlayedCards } from "./usePlayedCards";
import { TabooCountdownGame } from "./TabooCountdownGame";
import { TabooRaceGame } from "./TabooRaceGame";
import { TabooSetupForm } from "./TabooSetupForm";
import { defaultRoundChoices, type RoundChoice, type TabooScreen } from "./tabooSetupModel";
import type { TabooCountdownSession, TabooRaceSession } from "./tabooStartPlan";
import { useTabooClassicGame } from "./useTabooClassicGame";
import { useTabooSettingsView } from "./useTabooSettingsView";
import { useTabooStart } from "./useTabooStart";

/** How a word is explained: said (Taboo) or mimed (pantomime). */
export type ExplainStyle = "speak" | "mime";

interface TabooSetupProps {
  cardLanguage: SupportedLanguage;
  cards: readonly TabooCard[];
  /** The standard categories with their names; only those with cards are offered. */
  categoryInfos?: readonly TabooCategoryInfo[];
  children?: ReactNode;
  /** Changes the card language; without it the language is not offered in the settings. */
  onCardLanguageChange?: ((language: SupportedLanguage) => void) | undefined;
  /** Tells the host which screen is shown, so it can keep the scroll position of the menu. */
  onScreenChange?: ((screen: TabooScreen) => void) | undefined;
  /** Selectable rounds per team; tests use short games, the app offers short/medium/long/unlimited. */
  roundChoices?: readonly RoundChoice[];
}

function parseExplain(raw: unknown): ExplainStyle | undefined {
  return raw === "speak" || raw === "mime" ? raw : undefined;
}

/**
 * Taboo as a whole: the line-up is the first view, the settings are their own view above it, and a
 * started game runs in its mode. This container only joins the parts and keeps what they share:
 * the settings view (`useTabooSettingsView`), starting a game and its cards (`useTabooStart`), the
 * game of the mode "Klassisch" (`useTabooClassicGame`, shown by `TabooClassicScreens`) and the game
 * of the mode "Auf Zeit" (`TabooRaceGame`).
 */
export function TabooSetup({
  cardLanguage,
  cards: standardCards,
  categoryInfos: standardInfos = builtInCategories,
  children,
  onCardLanguageChange,
  onScreenChange,
  roundChoices = defaultRoundChoices,
}: TabooSetupProps) {
  // How the words are explained: said (Taboo, with forbidden words) or mimed (own cards without forbidden words).
  const [explain, setExplain] = usePersistentState<ExplainStyle>(
    "taboo.explain",
    () => "speak",
    parseExplain,
  );
  // Pantomime: the cards of the app and the player's own pantomime cards; otherwise only cards with forbidden words.
  const cards =
    explain === "mime"
      ? [...pantomimeCards, ...standardCards.filter((card) => card.mime)]
      : standardCards.filter((card) => !card.mime);
  const categoryInfos = explain === "mime" ? pantomimeCategories : standardInfos;
  const categoryIds = [
    ...availableCategories(categoryInfos, cards, cardLanguage).map((info) => info.id),
    ...customCategoryIds(
      cards,
      cardLanguage,
      categoryInfos.map((info) => info.id),
    ),
  ];
  const [issues, setIssues] = useState<readonly ValidationIssue[]>([]);
  // Counts the start attempts, so a message that is still true is shown again as a notification.
  const [attempt, setAttempt] = useState(0);
  // The line-up is remembered between games, like in every game.
  const [teamSetup, setTeamSetup] = usePersistentState(
    "taboo.lineup",
    initialTeamSetup,
    parseSavedTeamSetup,
  );
  const [lineupNotice, notifyLineup] = useNotice<LineupIssue>();
  // The game of the mode "Auf Zeit"; the key starts it anew when the same setup is played again.
  const [raceSession, setRaceSession] = useState<TabooRaceSession>();
  const [countdownSession, setCountdownSession] = useState<TabooCountdownSession>();

  const settings = useTabooSettingsView({
    categoryIds,
    setIssues,
  });
  const { t } = useTranslation();
  const game = useTabooClassicGame({ cardLanguage, cards });
  const played = usePlayedCards(cardLanguage);
  const { round, session, setSession } = game;
  const start = useTabooStart({
    cardLanguage,
    cards,
    categoryIds,
    countAttempt: () => setAttempt((count) => count + 1),
    game,
    notifyLineup,
    played,
    readSettings: settings.readSettings,
    setIssues,
    setCountdownSession,
    setRaceSession,
    teamSetup,
  });

  // The cards of the classic game are remembered as they are shown.
  const classicState = game.round?.state;
  useEffect(() => {
    if (!classicState || !("resolvedCardIds" in classicState)) return;
    played.remember(
      classicState.status === "roundRunning"
        ? [...classicState.resolvedCardIds, classicState.card.id]
        : classicState.resolvedCardIds,
    );
  }, [classicState, played]);

  /** A new setup: the settings as they start; the line-up stays, like in every game. */
  function startOver() {
    settings.resetForm();
  }

  function restart(keepConfiguration: boolean) {
    game.clearRound();
    setIssues([]);
    if (!keepConfiguration) {
      setSession(undefined);
      startOver();
    } else if (session) {
      // Same settings: back to the line-up, where the teams can be drawn anew; the cards are reused.
      start.rememberDeck(session.deck);
      setSession(undefined);
    }
  }

  function restartRace(keepConfiguration: boolean) {
    if (!raceSession) return;
    if (!keepConfiguration) {
      setRaceSession(undefined);
      startOver();
      return;
    }
    // Same settings: back to the line-up, the cards of the race are reused.
    start.rememberDeck(raceSession.pool);
    setRaceSession(undefined);
  }

  function restartCountdown(keepConfiguration: boolean) {
    if (!countdownSession) return;
    if (!keepConfiguration) {
      setCountdownSession(undefined);
      startOver();
      return;
    }
    // Same settings: back to the line-up, the cards of the game are reused.
    start.rememberDeck(countdownSession.pool);
    setCountdownSession(undefined);
  }

  // Leaving a game returns to the main window with the previous setup still filled in.
  function leaveClassicGame() {
    game.clearRound();
    setSession(undefined);
    setIssues([]);
  }
  // The bar of the running game names the round; without a round (the tiebreak, the end) the name of the game.
  const barState = round?.state ?? session?.state;
  const classicTurn =
    game.overview?.turn ?? (barState && "turn" in barState ? barState.turn : undefined);
  const classicStatus =
    barState && classicTurn
      ? barState.configuration.roundsPerTeam === "unlimited"
        ? t("tabooRound.roundOfUnlimited", { round: classicTurn.round })
        : t("tabooRound.roundOf", {
            round: classicTurn.round,
            total: barState.configuration.roundsPerTeam,
          })
      : undefined;

  // At the PC the line-up and the settings are side by side; on a phone the settings are a view of
  // their own above the line-up.
  const desktop = useIsDesktop();
  const noGame = !session && !round && !raceSession && !countdownSession;
  const lineupVisible = (desktop || !settings.settingsOpen) && noGame;
  const splitVisible = desktop && noGame;
  const settingsOnItsOwn = !desktop && settings.settingsOpen && noGame;
  const settingsVisible = settingsOnItsOwn || splitVisible;
  // When the settings open, the line-up goes away with the button that was pressed: the focus goes to
  // the chosen tab of the settings, so the keyboard and screen readers start there.
  const settingsScreen = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!settingsOnItsOwn) return;
    if (!focusIsLost()) return;
    settingsScreen.current
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.focus({ preventScroll: true });
  }, [settingsOnItsOwn]);

  const screen: TabooScreen = lineupVisible
    ? "lineup"
    : countdownSession
      ? "countdown"
      : raceSession
        ? "race"
        : round
          ? "game"
          : session
            ? "preparing"
            : "menu";
  useEffect(() => onScreenChange?.(screen), [onScreenChange, screen]);
  // The shared flow of the screens: the settings (on a phone, on their own) and the result lead back to the main
  // menu, the running classic game asks first. The race and the countdown tell their own screens.
  const classicEnded = game.finished !== undefined && (!game.finished.tiebreak || game.wrapUpDone);
  const flowScreen: GameScreen = settingsOnItsOwn
    ? "setup"
    : round || session
      ? classicEnded
        ? "end"
        : "game"
      : "menu";
  useGameScreen(
    flowScreen,
    settingsOnItsOwn
      ? () => {
          settings.setSettingsOpen(false);
        }
      : leaveClassicGame,
    {
      pause:
        (game.runningTurn || game.tiebreakActive) && round
          ? { paused: round.pausedAt !== undefined, onToggle: game.togglePause }
          : undefined,
      status: classicStatus,
    },
  );

  /** "Done" in the settings: back to the line-up, if the settings are complete. */
  function closeSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempt((count) => count + 1);
    if (!settings.readSettings()) return;
    setIssues([]);
    start.setShortage(undefined);
    game.setDeckEmpty(false);
    settings.setSettingsOpen(false);
  }

  /** Any change of the setup invalidates the prepared cards. */
  function handleFormChange() {
    settings.remember();
    start.setShortage(undefined);
    setSession(undefined);
    setRaceSession(undefined);
    setCountdownSession(undefined);
    game.setDeckEmpty(false);
  }

  return (
    <div className="taboo-setup kit-menu-split" data-split={splitVisible}>
      <TabooClassicScreens
        game={game}
        onEndGame={leaveClassicGame}
        onNewSetup={() => restart(false)}
        onSameSetup={() => restart(true)}
      />
      {lineupVisible && (
        <TabooLineup
          attempt={attempt}
          deckEmpty={game.deckEmpty}
          issues={issues}
          lineupNotice={lineupNotice}
          onChange={(next) => {
            // A changed line-up invalidates the prepared cards.
            start.setShortage(undefined);
            setIssues([]);
            setTeamSetup(next);
          }}
          onOpenSettings={() => {
            start.setShortage(undefined);
            settings.setSettingsOpen(true);
          }}
          onSubmit={start.startGame}
          shortage={start.shortage}
          value={teamSetup}
        />
      )}
      {countdownSession && (
        <TabooCountdownGame
          difficulties={countdownSession.difficulties}
          initial={countdownSession.state}
          onCardsPlayed={played.remember}
          key={`countdown-${countdownSession.key}`}
          onExit={() => setCountdownSession(undefined)}
          onNewSetup={() => restartCountdown(false)}
          onSameSetup={() => restartCountdown(true)}
          pool={countdownSession.pool}
        />
      )}
      {raceSession && (
        <TabooRaceGame
          cards={cards}
          difficulties={raceSession.difficulties}
          initial={raceSession.state}
          onCardsPlayed={played.remember}
          key={`race-${raceSession.key}`}
          onExit={() => setRaceSession(undefined)}
          onNewSetup={() => restartRace(false)}
          onSameSetup={() => restartRace(true)}
          pool={raceSession.pool}
        />
      )}
      <div
        className="taboo-setup__screen kit-menu-split__screen"
        hidden={!settingsVisible}
        ref={settingsScreen}
        key={`form-${settings.formVersion}-${explain}`}
      >
        <TabooSetupForm
          attempt={attempt}
          formRef={settings.formRef}
          messagesVisible={settingsOnItsOwn}
          rulesActive
          cardLanguage={cardLanguage}
          categoryIds={categoryIds}
          categoryInfos={categoryInfos}
          explain={explain}
          onExplainChange={setExplain}
          deckEmpty={game.deckEmpty}
          issues={issues}
          menuTab={settings.menuTab}
          mode={settings.mode}
          onCardLanguageChange={onCardLanguageChange}
          playedCards={played}
          onMenuTabChange={settings.setMenuTab}
          onChange={handleFormChange}
          onModeChange={(next) => {
            handleFormChange();
            settings.setMode(next);
          }}
          onSubmit={closeSettings}
          roundChoices={roundChoices}
          saved={settings.saved}
          shortage={start.shortage}
        >
          {children}
        </TabooSetupForm>
      </div>
    </div>
  );
}
