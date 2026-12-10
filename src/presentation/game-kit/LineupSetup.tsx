import { useTranslation } from "react-i18next";
import type { LineupConfig } from "../../business/shared/lineup";
import type { TeamSetupValue } from "../../business/shared/teamSetup";
import { PlayersSetup } from "./PlayersSetup";
import { SetupTabs, type SetupTab } from "./SetupTabs";
import { TeamsSetup } from "./TeamsSetup";

interface LineupSetupProps {
  /** What the game needs: a player list, teams, both. */
  readonly config: LineupConfig;
  readonly onChange: (value: TeamSetupValue) => void;
  readonly value: TeamSetupValue;
}

/**
 * The line-up of any game, built from its `LineupConfig`: a collapsible box "Players" when the game
 * has a player list and a collapsible box "Teams" when it has teams. A game without teams (everyone
 * plays for himself) shows only the players, a game that does not need names (like Taboo) has the
 * player box collapsed. Every game remembers its own line-up.
 */
export function LineupSetup({ config, onChange, value }: LineupSetupProps) {
  const { t } = useTranslation();
  const rules = config.teams === "off" ? undefined : config.teams;
  const hasPlayers = config.players !== "off";

  const tabs: SetupTab[] = [];
  if (hasPlayers) {
    tabs.push({
      content: <PlayersSetup onChange={onChange} value={value} />,
      id: "players",
      // The tabs name what can be chosen, not what is chosen: a game that needs its players says how many
      // (from - to); with an optional player list the name stands alone.
      label:
        config.players === "required"
          ? t("kitSetup.playersTabRange", {
              maximum: config.maxPlayers,
              minimum: config.minPlayers,
            })
          : t("kitSetup.playersTab"),
    });
  }
  if (rules) {
    tabs.push({
      content: (
        <TeamsSetup onChange={onChange} rules={rules} value={value} withPlayers={hasPlayers} />
      ),
      id: "teams",
      label: t("kitSetup.teamsTab", { maximum: rules.maxTeams, minimum: rules.minTeams }),
    });
  }

  // Names are only needed when the game asks for them; otherwise the teams come first.
  return (
    <SetupTabs
      ariaLabel={t("kitSetup.lineupTabs")}
      initial={config.players === "required" || rules === undefined ? "players" : "teams"}
      tabs={tabs}
    />
  );
}
