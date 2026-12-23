import { useId } from "react";
import { useTranslation } from "react-i18next";
import { maxVolume, useFeedback } from "./FeedbackContext";

/** The volume of the app as a slider from 0 to 10; letting it go plays a sample. */
export function VolumeSlider() {
  const { t } = useTranslation();
  const { volume, setVolume, keepVolume, play } = useFeedback();
  const id = useId();
  const done = () => {
    keepVolume();
    play("correct");
  };
  return (
    <div className="kit-volume">
      <label htmlFor={id}>{t("kitSound.level")}</label>
      <div className="kit-volume__box">
        <input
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
        <output htmlFor={id}>{volume}</output>
      </div>
    </div>
  );
}
