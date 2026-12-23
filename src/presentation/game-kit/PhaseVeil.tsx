import { useState } from "react";

/** The screen fades into the night or the sunrise for a moment. Only decoration; it takes no taps. */
export function PhaseVeil({ time }: { readonly time: "day" | "night" }) {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div
      aria-hidden="true"
      className="kit-veil"
      data-testid="veil"
      data-time={time}
      onAnimationEnd={() => setDone(true)}
    >
      {time === "day" ? "☀️" : "🌙"}
    </div>
  );
}
