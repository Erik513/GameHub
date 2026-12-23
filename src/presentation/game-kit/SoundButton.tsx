import { useTranslation } from "react-i18next";
import { Button } from "../components";
import { useFeedback } from "./FeedbackContext";

/** Mutes the sound and brings it back; in the bar of every running game, where the app settings are not reachable. */
export function SoundButton() {
  const { t } = useTranslation();
  const { available, level, toggleMute } = useFeedback();
  if (!available) return null;
  const muted = level === "off";
  const label = t(muted ? "kitSound.unmute" : "kitSound.mute");
  return (
    <Button aria-label={label} onClick={toggleMute} title={label} variant="secondary">
      <svg aria-hidden="true" focusable="false" height="20" viewBox="0 0 24 24" width="20">
        <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
        <path
          d={muted ? "m16 9 5 6m0-6-5 6" : "M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    </Button>
  );
}
