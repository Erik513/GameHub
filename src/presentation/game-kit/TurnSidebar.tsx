import type { ReactNode } from "react";

/** One team in the side panel. */
export interface TurnSidebarRow {
  /** True for a team that is marked, for example the one that is ticked in this round. */
  readonly active?: boolean;
  readonly id: string;
  /** The place of the team, for example "1." (equal scores share a place). */
  readonly place?: string;
  readonly name: string;
  /** True for a team that is out (the tiebreak is played without it). */
  readonly out?: boolean;
  /** What the team has, for example the points. */
  readonly value?: string;
}

interface TurnSidebarProps {
  /** The keys of the screen with what they do, one line each; shown at the foot of the panel. */
  readonly keys?: readonly string[];
  /** A line under the standing, for example the target score. */
  readonly note?: string;
  readonly rows?: readonly TurnSidebarRow[];
  /** Own content under the rows, for example a list of players with more than a name (Werewolf). */
  readonly children?: ReactNode;
  readonly title: string;
}

/**
 * The side panel of a turn or round at the PC (from 64 rem): the standing of every team and the keys
 * of the screen. It is not shown on a phone. A game puts it in a `kit-turn-layout` screen, so the
 * panel stands right of the content and the navigation (`StartBar`) stays the bottom row over the whole width.
 */
export function TurnSidebar({ children, keys = [], note, rows = [], title }: TurnSidebarProps) {
  return (
    <aside aria-label={title} className="kit-turn-sidebar">
      <p className="kit-turn-sidebar__title">{title}</p>
      <ol>
        {rows.map((row) => (
          <li data-active={row.active ?? false} data-out={row.out ?? false} key={row.id}>
            <span className="kit-turn-sidebar__name">
              {row.place !== undefined && `${row.place} `}
              {row.name}
            </span>
            {row.value !== undefined && (
              <span className="kit-turn-sidebar__value">{row.value}</span>
            )}
          </li>
        ))}
      </ol>
      {children}
      {note && <p className="kit-turn-sidebar__note">{note}</p>}
      {keys.length > 0 && (
        <ul aria-hidden="true" className="kit-turn-sidebar__keys">
          {keys.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </aside>
  );
}
