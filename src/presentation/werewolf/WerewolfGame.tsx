import { useMemo, useState } from "react";
import {
  emptyFixedDraft,
  normalizeFixedDraft,
  parseSavedFixedDraft,
} from "../../business/games/werewolf/fixedConfiguration";
import {
  chooseNarrator,
  emptyWerewolfLineup,
  parseSavedLineup,
  setParticipants,
} from "../../business/games/werewolf/lineup";
import {
  emptyVariableDraft,
  normalizeVariableDraft,
  parseSavedVariableDraft,
} from "../../business/games/werewolf/variableConfiguration";
import { useGameRulesButton, useGameScreen } from "../GameChrome";
import { GameMenu, usePersistentState } from "../game-kit";
import { WerewolfConfiguration, type RolesMode } from "./WerewolfConfiguration";
import { NarratorView } from "./NarratorView";
import { parseNarratorLevel, type NarratorLevel } from "./experiencedFlow";
import {
  allWerewolfSounds,
  parseWerewolfSounds,
  WerewolfSoundsContext,
  type WerewolfSounds,
} from "./werewolfSounds";
import { useWerewolfSession } from "./useWerewolfSession";
import { WerewolfLineup } from "./WerewolfLineup";
import { WerewolfRulesDialog } from "./WerewolfRules";

/**
 * While the game is developed (the dev server, not the tests and not a build) the line-up starts with
 * twelve players and the narrator Max, so a screen can be looked at without setting this up by hand first.
 */
function initialLineup() {
  if (!import.meta.env.DEV || import.meta.env.MODE === "test") return emptyWerewolfLineup;
  const names = "Anna Ben Cleo Dora Emil Finn Gina Hans Ida Jan Kim Lea Max".split(" ");
  return chooseNarrator(setParticipants(emptyWerewolfLineup, names), "Max");
}

/**
 * The main window of Werewolf. For now it holds the line-up (participants, narrator, seats) and the
 * configuration of the fixed roles; the role assignment and the narrator view follow in the next
 * development steps. Both are kept while the narrator goes back and forth.
 */
export function WerewolfGame() {
  // Both are remembered between games, so a new game starts with the last line-up and configuration.
  const [lineup, setLineup] = usePersistentState(
    "werewolf.lineup",
    initialLineup,
    parseSavedLineup,
  );
  const [savedDraft, setDraft] = usePersistentState(
    "werewolf.configuration",
    () => emptyFixedDraft,
    parseSavedFixedDraft,
  );
  // What was saved may not fit the players of today: the roles that no longer fit are taken back.
  const draft = useMemo(
    () => normalizeFixedDraft(lineup.seats.length, savedDraft),
    [lineup.seats.length, savedDraft],
  );
  // The draft of the variable roles is kept apart from the fixed one and saved apart; so is the kind of roles.
  const [variableDraft, setVariableDraft] = usePersistentState(
    "werewolf.variableConfiguration",
    () => emptyVariableDraft,
    parseSavedVariableDraft,
  );
  const [mode, setMode] = usePersistentState<RolesMode>(
    "werewolf.rolesMode",
    () => "fixed",
    (raw) => (raw === "fixed" || raw === "variable" ? raw : undefined),
  );
  // How much the narrator taps: remembered like the other settings of the game.
  const [narratorLevel, setNarratorLevel] = usePersistentState<NarratorLevel>(
    "werewolf.narratorLevel",
    () => "beginner",
    parseNarratorLevel,
  );
  const [sounds, setSounds] = usePersistentState<WerewolfSounds>(
    "werewolf.sounds",
    () => allWerewolfSounds,
    parseWerewolfSounds,
  );
  const normalizedVariable = useMemo(
    () => normalizeVariableDraft(lineup.seats.length, variableDraft),
    [lineup.seats.length, variableDraft],
  );
  const game = useWerewolfSession();
  // Counts the games, so the narrator view starts afresh when the same setup is played again.
  const [match, setMatch] = useState(0);
  const deal = () => {
    setMatch((count) => count + 1);
    return game.start({
      fixedDraft: draft,
      lineup,
      mode,
      random: Math.random,
      variableDraft: normalizedVariable,
    });
  };
  // The rules stay reachable from the header in both views.
  const [rulesOpen, setRulesOpen] = useState(false);
  useGameRulesButton(true, () => setRulesOpen(true));
  // The shared flow of the screens: the end leads back to the main menu, the running game asks first (the
  // configuration belongs to `GameMenu`). While it runs the narrator shows its own bar.
  useGameScreen(
    game.session ? (game.session.present.status === "finished" ? "end" : "game") : "menu",
    game.end,
    // The result page has the bar of every game.
    { ownBar: game.session?.present.status !== "finished" },
  );

  const view = game.session ? (
    <WerewolfSoundsContext.Provider value={sounds}>
      <NarratorView
        key={match}
        onPlayAgain={deal}
        experienced={narratorLevel === "experienced"}
        onEnd={game.end}
        onRules={() => setRulesOpen(true)}
        onSession={game.replace}
        session={game.session}
        trail={game.trail}
      />
    </WerewolfSoundsContext.Provider>
  ) : (
    <GameMenu
      lineup={(openConfiguration) => (
        <WerewolfLineup
          lineup={lineup}
          onChange={(next) => {
            setLineup(next);
            // Fewer players take back the roles that no longer fit, so the configuration stays playable.
            setDraft((current) => normalizeFixedDraft(next.seats.length, current));
          }}
          onOpenConfiguration={openConfiguration}
          onStart={deal}
        />
      )}
      settings={(done) => (
        <WerewolfConfiguration
          draft={draft}
          onChange={setDraft}
          mode={mode}
          narratorLevel={narratorLevel}
          onDone={done}
          onModeChange={setMode}
          onNarratorLevelChange={setNarratorLevel}
          onSoundsChange={setSounds}
          sounds={sounds}
          onVariableChange={setVariableDraft}
          players={lineup.seats.length}
          variableDraft={normalizedVariable}
        />
      )}
    />
  );
  return (
    <>
      {view}
      <WerewolfRulesDialog onClose={() => setRulesOpen(false)} open={rulesOpen} />
    </>
  );
}
