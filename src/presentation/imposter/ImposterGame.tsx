import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  createImposterGame,
  type ImposterGame as Controller,
  type ImposterSettings,
} from "../../app/imposterGame";
import { useGameRulesButton, useGameScreen } from "../GameChrome";
import type { GameScreenProps } from "../gameModule";
import { usePersistentState } from "../game-kit";
import { ImposterConfiguration } from "./ImposterConfiguration";
import { ImposterLineup } from "./ImposterLineup";
import { ImposterRound } from "./ImposterRound";
import { ImposterRules } from "./ImposterRules";

/**
 * Imposter: main menu (line-up), settings and the running game, on the shared frame of every game. The running game
 * lives in memory only, so no role is ever stored.
 */
export function ImposterGame({ cardLanguage, onCardLanguageChange }: GameScreenProps) {
  const [playersText, setPlayersText] = usePersistentState(
    "imposter.players",
    () => "",
    (raw) => (typeof raw === "string" ? raw : undefined),
  );
  const [mode, setMode] = usePersistentState<ImposterSettings["mode"]>(
    "imposter.mode",
    () => "table",
    (raw) => (raw === "table" || raw === "secret" ? raw : undefined),
  );
  const [hint, setHint] = usePersistentState(
    "imposter.hint",
    () => false,
    (raw) => (typeof raw === "boolean" ? raw : undefined),
  );
  // Own cards come with their editor; until then the game plays the cards it brings.
  const settings: ImposterSettings = { cardSource: "standard", language: cardLanguage, mode, hint };
  const [configuring, setConfiguring] = useState(false);
  const [game, setGame] = useState<Controller | null>(null);
  useEffect(() => () => game?.dispose(), [game]);
  const [rulesOpen, setRulesOpen] = useState(false);
  useGameRulesButton(true, () => setRulesOpen(true));

  function start(): boolean {
    const next = createImposterGame(playersText, settings);
    setGame(next);
    return next !== null;
  }

  return (
    <>
      {game ? (
        <RunningImposter game={game} onLeave={() => setGame(null)} />
      ) : configuring ? (
        <SettingsScreen
          onChange={(next) => {
            setMode(next.mode);
            setHint(next.hint);
          }}
          onDone={() => setConfiguring(false)}
          onLanguageChange={onCardLanguageChange}
          settings={settings}
        />
      ) : (
        <Menu
          onChange={setPlayersText}
          onOpenSettings={() => setConfiguring(true)}
          onStart={start}
          playersText={playersText}
        />
      )}
      <ImposterRules onClose={() => setRulesOpen(false)} open={rulesOpen} />
    </>
  );
}

function Menu(props: Parameters<typeof ImposterLineup>[0]) {
  useGameScreen("menu", () => undefined);
  return <ImposterLineup {...props} />;
}

function SettingsScreen(props: Parameters<typeof ImposterConfiguration>[0]) {
  useGameScreen("setup", props.onDone);
  return <ImposterConfiguration {...props} />;
}

function RunningImposter({
  game,
  onLeave,
}: {
  readonly game: Controller;
  readonly onLeave: () => void;
}) {
  const { t } = useTranslation();
  const view = useSyncExternalStore(game.subscribe, game.getSnapshot);
  useGameScreen(view.status === "finished" ? "end" : "game", onLeave, {
    status: t(`imposterGame.phase.${view.status}`),
  });
  return (
    <ImposterRound
      dispatch={(action) => void game.dispatch(action)}
      onLeave={onLeave}
      view={view}
    />
  );
}
