import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  createWordBombGame,
  rememberWordBombPrompt,
  type WordBombGame as Controller,
} from "../../app/wordBombGame";
import {
  wordBombPromptKinds,
  type WordBombSettings,
} from "../../business/games/word-bomb/settings";
import { Button } from "../components";
import { useGameRulesButton, useGameScreen, type GameScreen } from "../GameChrome";
import type { GameScreenProps } from "../gameModule";
import { ScoreScreen, usePersistentState } from "../game-kit";
import { WordBombConfiguration } from "./WordBombConfiguration";
import { WordBombLineup } from "./WordBombLineup";
import { WordBombRound } from "./WordBombRound";
import { WordBombRules } from "./WordBombRules";
import { parseKinds, parseUsed } from "./wordBombSettings";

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
    parseUsed,
  );
  // The logic knows two ways to use the phone; they differ in nothing on screen, so the app always passes it on.
  const settings: WordBombSettings = { phoneMode: "passPhone", kinds, language: cardLanguage };
  const [configuring, setConfiguring] = useState(false);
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
        <RunningWordBomb game={game} onLeave={() => setGame(null)} />
      ) : configuring ? (
        <SettingsScreen
          onDone={() => setConfiguring(false)}
          onLanguageChange={onCardLanguageChange}
          onChange={(next) => {
            setKinds(next.kinds);
          }}
          settings={settings}
          used={used}
          onForget={() =>
            setUsed((current) => current.filter((id) => !id.startsWith(`${cardLanguage}-`)))
          }
        />
      ) : (
        <Menu
          onChange={setPlayersText}
          onOpenSettings={() => setConfiguring(true)}
          onStart={start}
          playersText={playersText}
        />
      )}
      <WordBombRules onClose={() => setRulesOpen(false)} open={rulesOpen} />
    </>
  );
}

function Menu(props: Parameters<typeof WordBombLineup>[0]) {
  useGameScreen("menu", () => undefined);
  return <WordBombLineup {...props} />;
}

function SettingsScreen(props: Parameters<typeof WordBombConfiguration>[0]) {
  useGameScreen("setup", props.onDone);
  return <WordBombConfiguration {...props} />;
}

function RunningWordBomb({
  game,
  onLeave,
}: {
  readonly game: Controller;
  readonly onLeave: () => void;
}) {
  const { t } = useTranslation();
  const view = useSyncExternalStore(game.subscribe, game.getSnapshot);
  const screen: GameScreen = view.status === "finished" ? "end" : "game";
  useGameScreen(screen, onLeave, {
    status: t("wordBombGame.round.status", { round: view.round }),
  });

  if (view.status === "finished") {
    return (
      <ScoreScreen
        actions={
          <Button onClick={onLeave} variant="success">
            {t("wordBombGame.end.again")}
          </Button>
        }
        ariaLabel={t("wordBombGame.end.title")}
        celebrate
        eyebrow={t("wordBombGame.end.title")}
        winner={{ label: t("wordBombGame.end.winner"), names: view.winner }}
      >
        {/* Whoever left last is second. */}
        <ol aria-label={t("wordBombGame.end.ranking")} className="wb-ranking">
          {[...view.eliminated].reverse().map((player, index) => (
            <li key={player}>
              <span className="wb-ranking__place">{index + 2}</span>
              <strong>{player}</strong>
            </li>
          ))}
        </ol>
      </ScoreScreen>
    );
  }
  return <WordBombRound dispatch={(action) => void game.dispatch(action)} view={view} />;
}
