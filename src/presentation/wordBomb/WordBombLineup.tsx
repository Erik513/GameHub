import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { parsePlayers } from "../../business/shared/players";
import { initialTeamSetup } from "../../business/shared/teamSetup";
import { Button, Icon, Toast, useNotice } from "../components";
import { LineupScreen, PlayersSetup, SeatsTab, SetupTabs } from "../game-kit";
import { wordBombPlayerLimits } from "./wordBombSettings";

interface WordBombLineupProps {
  /** The players, one per line, in the order they sit in the circle. */
  readonly playersText: string;
  readonly onChange: (playersText: string) => void;
  readonly onOpenSettings: () => void;
  /** Starts the game; false when it cannot be played. */
  readonly onStart: () => boolean;
}

/**
 * The main menu of the word bomb: who takes part ("Players") and in which order they sit ("Seats"), and at the bottom
 * the settings and "Start game". The start can always be pressed; a notification says what is missing.
 */
export function WordBombLineup({
  playersText,
  onChange,
  onOpenSettings,
  onStart,
}: WordBombLineupProps) {
  const { t } = useTranslation();
  const [notice, notify] = useNotice<string>();
  const players = parsePlayers(playersText);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { minimum, maximum } = wordBombPlayerLimits;
    if (players.length < minimum) notify(t("wordBombGame.lineup.tooFew", { minimum }));
    else if (players.length > maximum) notify(t("wordBombGame.lineup.tooMany", { maximum }));
    else if (!onStart()) notify(t("wordBombGame.lineup.startFailed"));
  }

  function move(player: string, toIndex: number) {
    const others = players.filter((name) => name !== player);
    const target = Math.min(Math.max(toIndex, 0), others.length);
    onChange([...others.slice(0, target), player, ...others.slice(target)].join("\n"));
  }

  return (
    <LineupScreen
      ariaLabel={t("wordBombGame.lineup.label")}
      formId="word-bomb-lineup-form"
      messages={
        notice && (
          <Toast key={notice.id} tone="error">
            {notice.value}
          </Toast>
        )
      }
      onSubmit={submit}
      sideAction={
        <Button
          aria-label={t("wordBombGame.lineup.settings")}
          className="kit-lineup__settings"
          onClick={onOpenSettings}
          title={t("wordBombGame.lineup.settings")}
          variant="primary"
        >
          <Icon name="sliders" />
        </Button>
      }
      startLabel={t("wordBombGame.lineup.start")}
    >
      <SetupTabs
        ariaLabel={t("wordBombGame.lineup.label")}
        tabs={[
          {
            content: (
              <PlayersSetup
                onChange={(value) => onChange(value.playersText)}
                value={{ ...initialTeamSetup(), playersText }}
              />
            ),
            id: "players",
            label: t("wordBombGame.lineup.playersTab", wordBombPlayerLimits),
          },
          {
            content: (
              <SeatsTab
                emptyText={t("wordBombGame.lineup.seatsEmpty")}
                hint={t("wordBombGame.lineup.seatsHint")}
                names={players}
                onMove={move}
              />
            ),
            id: "seats",
            label: t("wordBombGame.lineup.seatsTab"),
          },
        ]}
      />
    </LineupScreen>
  );
}
