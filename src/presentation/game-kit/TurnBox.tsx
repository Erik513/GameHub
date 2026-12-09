interface TurnBoxProps {
  /** The small line above, for example "Your turn". */
  readonly label: string;
  /** Large: usually the player whose turn it is. */
  readonly name: string;
  /** A small line below the name, for example the task of the round. */
  readonly note?: string;
  /** A thin bar at the top that shows how far the game is, like the bar of the screens between two turns. */
  readonly progress?: { readonly max: number; readonly value: number };
}

/** The box above a running game that says whose turn it is, the same in every game that passes the phone. */
export function TurnBox({ label, name, note, progress }: TurnBoxProps) {
  return (
    <div className="kit-turn">
      {progress && (
        <div
          aria-label={label}
          aria-valuemax={progress.max}
          aria-valuemin={0}
          aria-valuenow={progress.value}
          className="kit-progress"
          role="progressbar"
        >
          <span style={{ width: `${Math.min(100, (progress.value / progress.max) * 100)}%` }} />
        </div>
      )}
      <span>{label}</span>
      <h2>{name}</h2>
      {note && <p className="kit-turn__note">{note}</p>}
    </div>
  );
}
