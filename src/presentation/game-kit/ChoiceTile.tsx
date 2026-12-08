import type { InputHTMLAttributes, ReactNode } from "react";

type ChoiceTileProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & {
  /** The name on the tile, with an optional `<small>` line below it. */
  readonly children: ReactNode;
};

/**
 * One tile of a grid where several things can be chosen (card categories, task types). The grid around it is
 * `kit-choice-grid kit-choice-grid--categories`: three equally wide columns of equally high tiles.
 */
export function ChoiceTile({ children, ...input }: ChoiceTileProps) {
  return (
    <label className="kit-choice">
      <input {...input} type="checkbox" />
      <span>{children}</span>
    </label>
  );
}
