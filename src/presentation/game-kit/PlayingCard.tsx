import type { HTMLAttributes } from "react";

/**
 * The playing card of every game: the shape of a real card, as large as the room it gets, with the same frame
 * everywhere. A game only fills it. A secret card which turns over is a `RevealCard` and looks the same.
 */
export function PlayingCard({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className="kit-card-room">
      <div {...props} className={`kit-playing-card ${className}`.trim()} />
    </div>
  );
}
