import type { FormEvent, ReactNode } from "react";
import { parsePlayers } from "../../business/shared/players";
import { initialTeamSetup } from "../../business/shared/teamSetup";
import { Button, Icon, Toast, useNotice } from "../components";
import { LineupScreen } from "./LineupScreen";
import { PlayersSetup } from "./PlayersSetup";
import { SeatsTab } from "./SeatsTab";
import { SetupTabs } from "./SetupTabs";

interface CircleLineupProps {
  /** The players, one per line, in the order they sit in the circle. */
  readonly playersText: string;
  readonly onChange: (playersText: string) => void;
  readonly onOpenSettings: () => void;
  /** A second icon button left of the settings button, for example the own cards of a game. */
  readonly extraAction?: ReactNode;
  /** Starts the game; false when it cannot be played. */
  readonly onStart: () => boolean;
  readonly formId: string;
  readonly limits: { readonly minimum: number; readonly maximum: number };
  readonly texts: {
    readonly label: string;
    readonly playersTab: string;
    readonly seatsTab: string;
    readonly seatsHint: string;
    readonly seatsEmpty: string;
    readonly settings: string;
    readonly start: string;
    readonly tooFew: string;
    readonly tooMany: string;
    readonly startFailed: string;
  };
}

/**
 * The main menu of a game that is played in a circle without teams: who takes part ("Players") and in which order they
 * sit ("Seats"), and at the bottom the settings and "Start game". The start can always be pressed; a notification says
 * what is missing.
 */
export function CircleLineup({
  playersText,
  onChange,
  onOpenSettings,
  extraAction,
  onStart,
  formId,
  limits,
  texts,
}: CircleLineupProps) {
  const [notice, notify] = useNotice<string>();
  const players = parsePlayers(playersText);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (players.length < limits.minimum) notify(texts.tooFew);
    else if (players.length > limits.maximum) notify(texts.tooMany);
    else if (!onStart()) notify(texts.startFailed);
  }

  function move(player: string, toIndex: number) {
    const others = players.filter((name) => name !== player);
    const target = Math.min(Math.max(toIndex, 0), others.length);
    onChange([...others.slice(0, target), player, ...others.slice(target)].join("\n"));
  }

  return (
    <LineupScreen
      ariaLabel={texts.label}
      formId={formId}
      messages={
        notice && (
          <Toast key={notice.id} tone="error">
            {notice.value}
          </Toast>
        )
      }
      onSubmit={submit}
      sideAction={
        <>
          {extraAction}
          <Button
            aria-label={texts.settings}
            className="kit-lineup__settings"
            onClick={onOpenSettings}
            title={texts.settings}
            variant="primary"
          >
            <Icon name="sliders" />
          </Button>
        </>
      }
      startLabel={texts.start}
    >
      <SetupTabs
        ariaLabel={texts.label}
        tabs={[
          {
            content: (
              <PlayersSetup
                onChange={(value) => onChange(value.playersText)}
                value={{ ...initialTeamSetup(), playersText }}
              />
            ),
            id: "players",
            label: texts.playersTab,
          },
          {
            content: (
              <SeatsTab
                emptyText={texts.seatsEmpty}
                hint={texts.seatsHint}
                names={players}
                onMove={move}
              />
            ),
            id: "seats",
            label: texts.seatsTab,
          },
        ]}
      />
    </LineupScreen>
  );
}
