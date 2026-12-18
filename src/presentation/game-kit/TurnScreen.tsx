import type { HTMLAttributes, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFocusOnShow } from "./useFocusOnShow";
import { TurnSidebar } from "./TurnSidebar";

/**
 * One screen of a running game, the same in every game: one page without scrolling (`kit-onepage`), focus on the
 * screen when it appears, and at the PC (from 64 rem) a side panel (`sidebar`) right of the content with the navigation
 * (`StartBar`) as the bottom row. Pass a `TurnSidebar`, or `PlayersSidebar` where only the names are shown.
 */
export function TurnScreen({
  children,
  className,
  label,
  onePage = true,
  sidebar,
  ...rest
}: {
  readonly children: ReactNode;
  readonly className?: string;
  readonly label: string;
  /** False for a screen that already is one page of its own (Taboo: a grid with its own rows). */
  readonly onePage?: boolean;
  /** The side panel; a game may also put it among the children. */
  readonly sidebar?: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "aria-label" | "children" | "className">) {
  const focus = useFocusOnShow<HTMLElement>();
  return (
    <section
      {...rest}
      aria-label={label}
      className={`${className ?? ""} ${onePage ? "kit-onepage" : ""} kit-turn-layout focus-target`
        .replace(/\s+/g, " ")
        .trim()}
      ref={focus}
      tabIndex={-1}
    >
      {children}
      {sidebar}
    </section>
  );
}

/** The side panel with the names of the players, the one whose turn it is marked. */
export function PlayersSidebar({
  active,
  players,
}: {
  readonly active: string | null;
  readonly players: readonly string[];
}) {
  const { t } = useTranslation();
  return (
    <TurnSidebar
      rows={players.map((player) => ({ active: player === active, id: player, name: player }))}
      title={t("kitPlayers.sidebar")}
    />
  );
}
