import { useTranslation } from "react-i18next";
import { ChoiceGroup, InfoButton } from "../game-kit";
import type { NarratorLevel } from "./experiencedFlow";

/** The general rules that both kinds of roles share. */
export interface GeneralRules {
  readonly attackOnFirstNight: boolean;
}

/** When the werewolves attack first, as one row: the name with its "i" on the left, the choice on the right. */
export function AttackChoice({
  onChange,
  rules,
}: {
  readonly onChange: (key: keyof GeneralRules, value: boolean) => void;
  readonly rules: GeneralRules;
}) {
  const { t } = useTranslation();
  const legend = t("werewolfConfig.attackLabel");
  const value = rules.attackOnFirstNight ? "night1" : "night2";

  return (
    <div className="ww-core__row">
      <div className="ww-core__label">
        <h4>{t("werewolfConfig.attackShort")}</h4>
        <InfoButton
          closeLabel={t("werewolfConfig.infoClose")}
          label={t("werewolfConfig.infoLabel", { name: legend })}
          text={t("werewolfConfig.attackInfo")}
          title={legend}
        />
      </div>
      <ChoiceGroup
        hideLegend
        initial={value}
        legend={legend}
        name="attack"
        onChange={(next) => onChange("attackOnFirstNight", next === "night1")}
        options={[
          { label: t("werewolfConfig.attackNight1"), value: "night1" },
          { label: t("werewolfConfig.attackNight2"), value: "night2" },
        ]}
        value={value}
      />
    </div>
  );
}

/** How much the narrator taps (not a rule of the game, so it is kept apart from the drafts of the roles). */
export function NarratorChoice({
  level,
  onChange,
}: {
  readonly level: NarratorLevel;
  readonly onChange: (level: NarratorLevel) => void;
}) {
  const { t } = useTranslation();
  const legend = t("werewolfConfig.narratorLabel");

  return (
    <ChoiceGroup
      info={{
        closeLabel: t("werewolfConfig.infoClose"),
        label: t("werewolfConfig.infoLabel", { name: legend }),
        text: t("werewolfConfig.narratorInfo"),
        title: legend,
      }}
      initial={level}
      legend={legend}
      name="narrator"
      onChange={(value) => onChange(value === "experienced" ? "experienced" : "beginner")}
      options={[
        { label: t("werewolfConfig.narratorBeginner"), value: "beginner" },
        { label: t("werewolfConfig.narratorExperienced"), value: "experienced" },
      ]}
      value={level}
    />
  );
}
