import { useEffect, useState, useSyncExternalStore } from "react";
import {
  createWordBombGame,
  rememberWordBombPrompt,
  wordBombPromptKinds,
  type WordBombGame as Controller,
  type WordBombSettings,
} from "../../app/wordBombGame";
import { useGameRulesButton, useGameScreen, type GameScreen } from "../GameChrome";
import type { GameScreenProps } from "../gameModule";
import { GameMenu, usePersistentState, parsePlayedIds } from "../game-kit";
import { WordBombConfiguration } from "./WordBombConfiguration";
import { WordBombEnd } from "./WordBombEnd";
import { WordBombLineup } from "./WordBombLineup";
import { WordBombRound } from "./WordBombRound";
import { WordBombRules } from "./WordBombRules";
import { parseKinds } from "./wordBombSettings";

/**
 * The word bomb: main menu (line-up), settings, the running game and its end, on the shared frame of every game. The
 * running game lives in memory (the controller owns the bomb); leaving it disposes of the controller.
 */
export function WordBombGame({ cardLanguage, onCardLanguageChange }: GameScreenProps) {
  const [playersText, setPlayersText] = usePersistentState(
    "wordBomb.players",
    () => "",
    (raw) => (typeof raw === "string" ? raw : undefined),
  );
  const [kinds, setKinds] = usePersistentState(
    "wordBomb.kinds",
    () => wordBombPromptKinds,
    parseKinds,
  );
  // Played tasks stay played across matches, until their type is through or the group forgets them.
  const [used, setUsed] = usePersistentState<readonly string[]>(
    "wordBomb.used",
    () => [],
    parsePlayedIds,
  );
  // The logic knows two ways to use the phone; they differ in nothing on screen, so the app always passes it on.
  const settings: WordBombSettings = { phoneMode: "passPhone", kinds, language: cardLanguage };
  const [game, setGame] = useState<Controller | null>(null);
  // The bomb and the listeners of the browser end with the game, also when the game is left through the app.
  useEffect(() => () => game?.dispose(), [game]);
  const [rulesOpen, setRulesOpen] = useState(false);
  useGameRulesButton(true, () => setRulesOpen(true));

  function start(): boolean {
    const next = createWordBombGame(playersText, settings, undefined, {
      used,
      onDraw: (id) => setUsed((current) => rememberWordBombPrompt(current, id)),
    });
    setGame(next);
    return next !== null;
  }

  return (
    <>
      {game ? (
        <RunningWordBomb game={game} onLeave={() => setGame(null)} onPlayAgain={start} />
      ) : (
        <GameMenu
          lineup={(openSettings) => (
            <WordBombLineup
              onChange={setPlayersText}
              onOpenSettings={openSettings}
              onStart={start}
              playersText={playersText}
            />
          )}
          settings={(done) => (
            <WordBombConfiguration
              onChange={(next) => setKinds(next.kinds)}
              onDone={done}
              onForget={() =>
                setUsed((current) => current.filter((id) => !id.startsWith(`${cardLanguage}-`)))
              }
              onLanguageChange={onCardLanguageChange}
              settings={settings}
              used={used}
            />
          )}
        />
      )}
      <WordBombRules onClose={() => setRulesOpen(false)} open={rulesOpen} />
    </>
  );
}

function RunningWordBomb({
  game,
  onLeave,
  onPlayAgain,
}: {
  readonly game: Controller;
  readonly onLeave: () => void;
  readonly onPlayAgain: () => void;
}) {
  const view = useSyncExternalStore(game.subscribe, game.getSnapshot);
  const screen: GameScreen = view.status === "finished" ? "end" : "game";
  useGameScreen(screen, onLeave);

  if (view.status === "finished") {
    return (
      <WordBombEnd
        eliminated={view.eliminated}
        onLeave={onLeave}
        onPlayAgain={onPlayAgain}
        winner={view.winner}
      />
    );
  }
  return <WordBombRound dispatch={(action) => void game.dispatch(action)} view={view} />;
}
