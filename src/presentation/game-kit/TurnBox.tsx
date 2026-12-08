interface TurnBoxProps {
  /** The small line above, for example "Your turn". */
  readonly label: string;
  /** Large: usually the player whose turn it is. */
  readonly name: string;
}

/** The box above a running game that says whose turn it is, the same in every game that passes the phone. */
export function TurnBox({ label, name }: TurnBoxProps) {
  return (
    <div className="kit-turn">
      <span>{label}</span>
      <h2>{name}</h2>
    </div>
  );
}
