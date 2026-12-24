import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../components";
import { maxVolume, useFeedback } from "./FeedbackContext";

/**
 * The sound in one row: the speaker switches it off and on, the slider sets the volume from 0 to 10 (letting it go
 * plays a sample). While the sound is off the slider keeps its place and is grey; a tap on it switches the sound on.
 */
export function VolumeSlider() {
  const { t } = useTranslation();
  const { volume, muted, setVolume, keepVolume, toggleMute, play } = useFeedback();
  const id = useId();
  // Dragged down to nothing the slider stays usable: only the switched off sound greys it.
  const off = muted && volume > 0;
  const label = t(muted ? "kitSound.unmute" : "kitSound.mute");
  const done = () => {
    keepVolume();
    play("correct");
  };
  return (
    <div className="kit-volume">
      <label htmlFor={id}>{t("kitSound.level")}</label>
      <div className="kit-volume__box" data-off={off || undefined}>
        <Button
          aria-label={label}
          className="kit-volume__speaker"
          onClick={toggleMute}
          title={label}
          variant="secondary"
        >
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
        <span className="kit-volume__track">
          <input
            disabled={off}
            id={id}
            max={maxVolume}
            min={0}
            onChange={(event) => setVolume(Number(event.target.value))}
            onKeyUp={done}
            onPointerUp={done}
            step={1}
            type="range"
            value={volume}
          />
          {/* A disabled slider gets no taps, so this takes them; keyboard users have the speaker. */}
          {off && <span aria-hidden="true" className="kit-volume__wake" onClick={toggleMute} />}
        </span>
        <output htmlFor={id}>{volume}</output>
      </div>
    </div>
  );
}
