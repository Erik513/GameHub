import { ChoiceTile } from "./ChoiceTile";

interface PlayerTilesProps {
  /** The players to choose from, in the order they are shown. */
  readonly names: readonly string[];
  /** The chosen player; an empty text when nobody is chosen. */
  readonly chosen: string;
  /** Gets the chosen player, or an empty text when the chosen one was tapped again. */
  readonly onChoose: (name: string) => void;
}

/** One player out of the group: equally wide, equally high tiles; a second tap takes the choice back. */
export function PlayerTiles({ names, chosen, onChoose }: PlayerTilesProps) {
  return (
    <div className="kit-choice-grid kit-choice-grid--categories kit-player-tiles">
      {names.map((name) => (
        <ChoiceTile
          checked={chosen === name}
          key={name}
          onChange={() => onChoose(chosen === name ? "" : name)}
        >
          {name}
        </ChoiceTile>
      ))}
    </div>
  );
}
