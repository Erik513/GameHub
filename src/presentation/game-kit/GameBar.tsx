import type { ComponentProps, ReactNode } from "react";
import { Icon } from "../components";
import { EndGameButton } from "./EndGameButton";
import { GameSettingsButton } from "./GameSettingsButton";

interface GameBarProps {
  /** Where the game stands, at the left (the night, the round …). */
  readonly status: ReactNode;
  /** The symbol in front of the status. */
  readonly icon?: ComponentProps<typeof Icon>["name"];
  /** What a screen reader says about the status, when the status itself is not enough. */
  readonly statusLabel?: string;
  /** A look of the status that the game styles itself (for example the day of Werewolf). */
  readonly tone?: string;
  /** Opens the rules, from the window of the settings button; without it that window has no rules. */
  readonly onRules?: () => void;
  /** The game's own buttons, left of the settings button (the overview, the pause …). */
  readonly children?: ReactNode;
  /** Ends the game (after the second tap); without it there is no button (the game ends another way). */
  readonly onEnd?: () => void;
}

/**
 * The bar of a running game, the same in every game: the status at the left, then the game's own buttons, the settings
 * (rules and sound) and "End game" at the right. While a game runs it takes the place of the header of the app.
 */
export function GameBar({
  status,
  icon,
  statusLabel,
  tone,
  onRules,
  children,
  onEnd,
}: GameBarProps) {
  return (
    <header className="kit-game-bar">
      <span
        className="kit-game-bar__status"
        data-icon={icon}
        {...(tone === undefined ? {} : { "data-tone": tone })}
        {...(statusLabel === undefined ? {} : { "aria-label": statusLabel, role: "img" })}
      >
        {icon && <Icon name={icon} />}
        <strong>{status}</strong>
      </span>
      {children}
      <GameSettingsButton onRules={onRules} />
      {onEnd && <EndGameButton compact onConfirm={onEnd} />}
    </header>
  );
}
