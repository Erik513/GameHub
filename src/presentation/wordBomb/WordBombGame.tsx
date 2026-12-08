import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { createWordBombGame, type WordBombGame as Controller } from "../../app/wordBombGame";
import {
  wordBombPromptKinds,
  type WordBombSettings,
} from "../../business/games/word-bomb/settings";
import { Button } from "../components";
import { useGameRulesButton, useGameScreen, type GameScreen } from "../GameChrome";
import type { GameScreenProps } from "../gameModule";
import { ActionRow, RulesDialog, RulesSection, ScoreScreen, usePersistentState } from "../game-kit";
import { WordBombConfiguration } from "./WordBombConfiguration";
import { WordBombLineup } from "./WordBombLineup";
import { WordBombRound } from "./WordBombRound";
import { parseKinds, parsePhoneMode } from "./wordBombSettings";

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
  const [phoneMode, setPhoneMode] = usePersistentState(
    "wordBomb.phoneMode",
    () => "passPhone" as const,
    parsePhoneMode,
  );
  const [kinds, setKinds] = usePersistentState(
    "wordBomb.kinds",
    () => wordBombPromptKinds,
    parseKinds,
  );
  const settings: WordBombSettings = { phoneMode, kinds, language: cardLanguage };
  const [configuring, setConfiguring] = useState(false);
  const [game, setGame] = useState<Controller | null>(null);
  // The bomb and the listeners of the browser end with the game, also when the game is left through the app.
  useEffect(() => () => game?.dispose(), [game]);
  const [rulesOpen, setRulesOpen] = useState(false);
  useGameRulesButton(true, () => setRulesOpen(true));

  function start(): boolean {
    const next = createWordBombGame(playersText, settings);
    setGame(next);
    return next !== null;
  }

  return (
    <>
      {game ? (
        <RunningWordBomb
          game={game}
          onNewGame={() => setGame(null)}
          onSamePlayers={() => void start()}
        />
      ) : configuring ? (
        <SettingsScreen
          onDone={() => setConfiguring(false)}
          onLanguageChange={onCardLanguageChange}
          onChange={(next) => {
            setPhoneMode(next.phoneMode);
            setKinds(next.kinds);
          }}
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
  onNewGame,
  onSamePlayers,
}: {
  readonly game: Controller;
  readonly onNewGame: () => void;
  readonly onSamePlayers: () => void;
}) {
  const { t } = useTranslation();
  const view = useSyncExternalStore(game.subscribe, game.getSnapshot);
  const screen: GameScreen = view.status === "finished" ? "end" : "game";
  useGameScreen(screen, onNewGame, {
    status: t("wordBombGame.round.status", { round: view.round }),
  });

  if (view.status === "finished") {
    return (
      <ScoreScreen
        actions={
          <ActionRow>
            <Button onClick={onSamePlayers} variant="secondary">
              {t("wordBombGame.end.samePlayers")}
            </Button>
            <Button onClick={onNewGame} variant="success">
              {t("wordBombGame.end.newGame")}
            </Button>
          </ActionRow>
        }
        ariaLabel={t("wordBombGame.end.title")}
        celebrate
        eyebrow={t("wordBombGame.end.title")}
        winner={{ label: t("wordBombGame.end.winner"), names: view.winner }}
      />
    );
  }
  return <WordBombRound dispatch={(action) => void game.dispatch(action)} view={view} />;
}

function WordBombRules({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <RulesDialog onClose={onClose} open={open} title={t("wordBombGame.rules.title")}>
      <RulesSection title={t("wordBombGame.rules.goalTitle")}>
        <p>{t("wordBombGame.rules.goal")}</p>
      </RulesSection>
      <RulesSection title={t("wordBombGame.rules.turnTitle")}>
        <p>{t("wordBombGame.rules.turn")}</p>
      </RulesSection>
      <RulesSection title={t("wordBombGame.rules.mistakeTitle")}>
        <p>{t("wordBombGame.rules.mistake")}</p>
      </RulesSection>
    </RulesDialog>
  );
}
