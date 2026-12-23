import { useCueOnShow, useFeedback } from "./FeedbackContext";
import { useEffect } from "react";

/**
 * The bang of an explosion: sound, vibration, a flash and a ring over the whole screen. The pieces that fly are the
 * `Burst` of the game. Only decoration, so it takes no taps; with reduced motion only sound and vibration stay.
 */
export function Blast() {
  const { vibrate } = useFeedback();
  useCueOnShow("explosion");
  useEffect(() => vibrate([200, 60, 400]), [vibrate]);
  return (
    <div aria-hidden="true" className="kit-blast" data-testid="blast">
      <span className="kit-blast__flash" />
      <span className="kit-blast__ring" />
    </div>
  );
}
