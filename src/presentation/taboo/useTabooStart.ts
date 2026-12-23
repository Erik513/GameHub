import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { buildDeck, interleaveByDifficulty } from "../../business/games/taboo/deck";
import type { TabooCard, ValidationIssue } from "../../business/games/taboo/model";
import { tabooLineup } from "../../business/games/taboo/lineup";
import { resolveLineup, validateLineup, type LineupIssue } from "../../business/shared/lineup";
import { shuffle } from "../../business/shared/random";
import { buildTeams, type TeamSetupValue } from "../../business/shared/teamSetup";
import type { SupportedLanguage } from "../../i18n";
import type { PlayedCards } from "./usePlayedCards";
import {
  cardShortageFor,
  planTabooStart,
  type CardShortage,
  type TabooCountdownSession,
  type TabooRaceSession,
} from "./tabooStartPlan";
import type { TabooSettings } from "./tabooSetupModel";
import type { TabooClassicGame } from "./useTabooClassicGame";

interface StartOptions {
  readonly cardLanguage: SupportedLanguage;
  readonly cards: readonly TabooCard[];
  /** Every category of the card language; choosing all of them means no filter. */
  readonly categoryIds: readonly string[];
  /** Counts a start attempt, so a message that is still true is shown again as a notification. */
  readonly countAttempt: () => void;
  readonly game: TabooClassicGame;
  /** Tells the player that the line-up cannot start (too few players and so on). */
  readonly notifyLineup: (issue: LineupIssue) => void;
  /** The memory for the played cards: new games prefer cards that were not played yet. */
  readonly played: PlayedCards;
  /** The settings as the form holds them; nothing when they are incomplete (the form says why). */
  readonly readSettings: () => TabooSettings | undefined;
  readonly setIssues: (issues: readonly ValidationIssue[]) => void;
  readonly setCountdownSession: (session: TabooCountdownSession) => void;
  readonly setRaceSession: (session: TabooRaceSession) => void;
  readonly teamSetup: TeamSetupValue;
}

/**
 * Starts a game from the line-up: checks the line-up and the settings, plans the game, gets the
 * cards (the ones before when the same game is played again, otherwise the cards of the app and the
 * player's own) and hands the prepared game to the mode. Messages about missing cards belong here.
 */
export function useTabooStart({
  cardLanguage,
  cards,
  categoryIds,
  countAttempt,
  game,
  notifyLineup,
  played,
  readSettings,
  setIssues,
  setCountdownSession,
  setRaceSession,
  teamSetup,
}: StartOptions) {
  const { t } = useTranslation();
  const [shortage, setShortage] = useState<CardShortage>();
  // The cards of the game that was just played; a replay with the same settings reuses them.
  const replayDeck = useRef<readonly TabooCard[] | undefined>(undefined);

  // Every game gets its own key, so the next one never takes over the state of the one before.
  const matches = useRef(0);

  function startGame(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    begin();
  }

  /** Starts a game with the line-up and the settings as they are. */
  function begin() {
    countAttempt();
    const settings = readSettings();
    if (!settings) return;
    // The game's own rules for the line-up (Taboo leaves players without a team out).
    const lineupIssue = validateLineup(tabooLineup, teamSetup)[0];
    if (lineupIssue) {
      notifyLineup(lineupIssue);
      return;
    }
    game.setDeckEmpty(false);
    setShortage(undefined);
    game.setSession(undefined);
    played.begin(settings.rememberPlayed);
    const reusable = replayDeck.current;
    replayDeck.current = undefined;
    const teams = buildTeams(resolveLineup(tabooLineup, teamSetup), {
      defaultName: (number) => t("kitTeams.defaultName", { number }),
    });
    const planned = planTabooStart({ categoryIds, cardLanguage, settings, teams });
    if (!planned.valid) {
      setIssues(planned.issues);
      return;
    }
    setIssues([]);
    const { plan } = planned;
    // A replay reuses the cards of the game before when they are enough for the new line-up.
    let deck: readonly TabooCard[] | undefined =
      reusable && !cardShortageFor(plan, reusable) ? shuffle(reusable) : undefined;
    if (!deck) {
      // Cards that were not played yet come first; when they are not enough the cards start anew. The
      // difficulties alternate evenly, also when most of the cards left are of one difficulty.
      const matching = buildDeck(cards, plan.filters, Math.random).cards;
      deck = interleaveByDifficulty(
        played.choose(matching, (candidates) => !cardShortageFor(plan, candidates)),
        matching,
        Math.random,
      );
    }
    const missing = cardShortageFor(plan, deck);
    if (missing) {
      setShortage(missing);
      return;
    }
    if (plan.countdown) {
      setCountdownSession({
        difficulties: plan.chosenDifficulties,
        key: ++matches.current,
        pool: deck,
        state: plan.countdown,
      });
      return;
    }
    if (plan.race) {
      setRaceSession({
        difficulties: plan.chosenDifficulties,
        key: ++matches.current,
        pool: deck,
        state: plan.race,
      });
      return;
    }
    if (plan.classic) game.setSession({ state: plan.classic, deck });
  }

  return {
    /** The cards of a game that is over, for the same setup played again. */
    rememberDeck: (deck: readonly TabooCard[]) => {
      replayDeck.current = deck;
    },
    setShortage,
    shortage,
    startGame,
    begin,
  };
}
