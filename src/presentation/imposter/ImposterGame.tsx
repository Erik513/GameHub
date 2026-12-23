import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  createImposterGame,
  imposterPool,
  standardImposterCards,
  type ImposterGame as Controller,
  type ImposterCardSource,
  type ImposterMode,
  type ImposterSettings,
} from "../../app/imposterGame";
import type { ImposterCardRepository } from "../../business/games/imposter/customCards";
import { parsePlayers } from "../../business/shared/players";
import { useGameBack, useGameRulesButton, useGameScreen } from "../GameChrome";
import type { GameScreenProps } from "../gameModule";
import { GameMenu, parsePlayedIds, usePersistentState } from "../game-kit";
import { ImposterCards } from "./ImposterCards";
import { ImposterConfiguration } from "./ImposterConfiguration";
import { ImposterGiver, type GiverDraft } from "./ImposterGiver";
import { emptyGiverDraft, imposterGiverMinimum } from "./imposterSettings";
import { ImposterLineup } from "./ImposterLineup";
import { ImposterRound } from "./ImposterRound";
import { ImposterRules } from "./ImposterRules";
import { useImposterCards } from "./useImposterCards";

/**
 * Imposter: main menu (line-up), settings and the running game, on the shared frame of every game. The running game
 * lives in memory only, so no role is ever stored.
 */
export function ImposterGame({
  cardLanguage,
  onCardLanguageChange,
  repository,
}: GameScreenProps & { readonly repository?: ImposterCardRepository | undefined }) {
  const [playersText, setPlayersText] = usePersistentState(
    "imposter.players",
    () => "",
    (raw) => (typeof raw === "string" ? raw : undefined),
  );
  const [hint, setHint] = usePersistentState(
    "imposter.hint",
    () => false,
    (raw) => (typeof raw === "boolean" ? raw : undefined),
  );
  const [cardSource, setCardSource] = usePersistentState<ImposterCardSource>(
    "imposter.cardSource",
    () => "standard",
    (raw) => (raw === "standard" || raw === "custom" || raw === "combined" ? raw : undefined),
  );
  const [mode, setMode] = usePersistentState<ImposterMode>(
    "imposter.mode",
    () => "normal",
    (raw) => (raw === "normal" || raw === "giver" ? raw : undefined),
  );
  // Played words stay played across matches, until all are through or the group forgets them.
  const [used, setUsed] = usePersistentState<readonly string[]>(
    "imposter.used",
    () => [],
    parsePlayedIds,
  );
  const players = parsePlayers(playersText);
  // The word giver needs one more person than the game; with fewer the normal game is played.
  const giverMode = mode === "giver" && players.length >= imposterGiverMinimum;
  const settings: ImposterSettings = { cardSource, language: cardLanguage, hint, mode };
  const [giving, setGiving] = useState(false);
  const [giverDraft, setGiverDraft] = useState<GiverDraft>(emptyGiverDraft);
  // The game was started from the word giver step, so "Back" from the first card leads back to it.
  const [fromGiver, setFromGiver] = useState(false);
  // After "Back" from the cards the word is covered: the first player holds the device and must not read it.
  const [giverCensored, setGiverCensored] = useState(false);
  const own = useImposterCards(repository);
  const [managing, setManaging] = useState(false);
  // The settings stay open while the own cards are managed, so "Done" there leads back to them.
  const [configuring, setConfiguring] = useState(false);
  useGameBack(managing, () => setManaging(false));
  const [game, setGame] = useState<Controller | null>(null);
  useEffect(() => () => game?.dispose(), [game]);
  const [rulesOpen, setRulesOpen] = useState(false);
  useGameRulesButton(true, () => setRulesOpen(true));

  function start(): boolean {
    if (giverMode) {
      setGiving(true);
      return true;
    }
    const next = createImposterGame(playersText, settings, Math.random, own.cards, undefined, {
      used,
      remember: setUsed,
    });
    setGame(next);
    return next !== null;
  }

  function leave() {
    setGame(null);
    setFromGiver(false);
    setGiverCensored(false);
    setGiverDraft(emptyGiverDraft);
  }

  return (
    <>
      {managing ? (
        <ImposterCards
          onDone={() => setManaging(false)}
          cardLanguage={cardLanguage}
          cards={own.cards}
          onAdd={own.add}
          onAddAll={own.addAll}
          standardCards={standardImposterCards(cardLanguage)}
          onRemove={own.remove}
          onUpdate={own.update}
        />
      ) : game ? (
        <RunningImposter
          game={game}
          onBackToStart={
            fromGiver
              ? () => {
                  setGame(null);
                  setGiverCensored(true);
                  setGiving(true);
                }
              : undefined
          }
          onLeave={leave}
          onPlayAgain={() => {
            leave();
            // With a word giver this leads to that step again: the next word is theirs to choose.
            start();
          }}
        />
      ) : giving ? (
        <GiverScreen
          censored={giverCensored}
          draft={giverDraft}
          hint={hint}
          onBack={() => {
            setGiving(false);
            setGiverCensored(false);
            setGiverDraft(emptyGiverDraft);
          }}
          onDraftChange={setGiverDraft}
          onStart={(giver, word, clue) => {
            const others = players.filter((player) => player !== giver).join("\n");
            const next = createImposterGame(others, settings, Math.random, [], { word, clue });
            if (!next) return false;
            setGame(next);
            setFromGiver(true);
            setGiverCensored(false);
            setGiving(false);
            return true;
          }}
          players={players}
        />
      ) : (
        <GameMenu
          view={{ open: configuring, onChange: setConfiguring }}
          lineup={(openSettings) => (
            <ImposterLineup
              onChange={setPlayersText}
              onOpenSettings={openSettings}
              onStart={start}
              playersText={playersText}
            />
          )}
          settings={(done) => (
            <ImposterConfiguration
              onChange={(next) => {
                setMode(next.mode ?? "normal");
                setHint(next.hint);
                setCardSource(next.cardSource ?? "standard");
              }}
              onDone={done}
              onLanguageChange={onCardLanguageChange}
              onOpenCards={() => setManaging(true)}
              ownCardCount={own.cards.filter((card) => card.language === cardLanguage).length}
              playerCount={players.length}
              settings={settings}
              pool={imposterPool(cardLanguage, cardSource, own.cards)}
              used={used}
              onForget={() =>
                setUsed((current) => current.filter((id) => !id.startsWith(`${cardLanguage}:`)))
              }
            />
          )}
        />
      )}
      <ImposterRules onClose={() => setRulesOpen(false)} open={rulesOpen} />
    </>
  );
}

function GiverScreen(props: Parameters<typeof ImposterGiver>[0] & { readonly onBack: () => void }) {
  const { t } = useTranslation();
  const { onBack, ...rest } = props;
  // The step belongs to the game already: the bar of the game, not the header of the menu.
  useGameScreen("game", onBack, { status: t("imposterGame.giver.title") });
  return <ImposterGiver {...rest} />;
}

function RunningImposter({
  game,
  onBackToStart,
  onLeave,
  onPlayAgain,
}: {
  readonly game: Controller;
  readonly onBackToStart: (() => void) | undefined;
  readonly onLeave: () => void;
  readonly onPlayAgain: () => void;
}) {
  const { t } = useTranslation();
  const view = useSyncExternalStore(game.subscribe, game.getSnapshot);
  useGameScreen(view.status === "finished" ? "end" : "game", onLeave, {
    status: t(`imposterGame.phase.${view.status}`),
  });
  return (
    <ImposterRound
      dispatch={(action) => void game.dispatch(action)}
      onBackToStart={onBackToStart}
      onLeave={onLeave}
      onPlayAgain={onPlayAgain}
      view={view}
    />
  );
}
