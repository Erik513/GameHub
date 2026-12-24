import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ConfigCardHead, ConfigInfo } from "./ConfigInfo";
import { WerewolfSymbol } from "./symbols/WerewolfSymbol";
import { AttackChoice, type GeneralRules } from "./GeneralSettings";

/** One wolf count the narrator can pick. */
export interface WolfOption {
  readonly count: number;
  /** Not pickable now (no game is possible with it, or there is nothing to choose). */
  readonly disabled: boolean;
  readonly recommended: boolean;
  readonly selected: boolean;
}

interface CoreBlockProps {
  /** The row with the choice between fixed and variable roles, on top of the box. */
  readonly modeChoice: ReactNode;
  /** True when there is nothing to choose (only one wolf count is possible). */
  readonly fixedWolves: boolean;
  readonly onPickWolves: (count: number) => void;
  /** True when more than one wolf count can be chosen (the draw picks one of them). */
  readonly severalWolves?: boolean;
  readonly onRule: (key: keyof GeneralRules, value: boolean) => void;
  readonly rules: GeneralRules;
  /** The number of villagers, or the range the draw can leave. */
  readonly villagers: string;
  readonly wolves: readonly WolfOption[];
}

/**
 * The top of the configuration, the same for fixed and variable roles: one box with four rows, the kind of roles, the
 * werewolves, the first night they attack, and who is always in (the villagers, the number the line-up leaves, and the one seer).
 */
export function CoreBlock({
  fixedWolves,
  modeChoice,
  onPickWolves,
  onRule,
  severalWolves = false,
  rules,
  villagers,
  wolves,
}: CoreBlockProps) {
  const { t } = useTranslation();
  const always = [
    { id: "villagers", name: t("werewolfConfig.villagers"), symbol: "villager", value: villagers },
    { id: "seer", name: t("werewolfConfig.seer"), symbol: "seer", value: "1" },
  ] as const;
  return (
    <section className="ww-core">
      {modeChoice}
      <div className="ww-core__row ww-card--wolves">
        <div className="ww-core__label">
          <ConfigCardHead
            id="wolves"
            name={t("werewolfConfig.wolves")}
            title={t("werewolfConfig.wolves")}
          />
        </div>
        <div
          aria-label={t("werewolfConfig.wolves")}
          className="ww-wolves"
          data-several={severalWolves || undefined}
          role="group"
        >
          {wolves.map((option) => (
            <div className="ww-wolves__option kit-press" key={option.count}>
              <button
                aria-pressed={option.selected}
                className="ww-wolves__button"
                data-fixed={fixedWolves || undefined}
                data-recommended={option.recommended || undefined}
                disabled={option.disabled}
                onClick={() => {
                  if (!fixedWolves) onPickWolves(option.count);
                }}
                type="button"
              >
                <WerewolfSymbol id="wolf" size={22} />
                {option.count}
              </button>
              {option.recommended && <small>{t("werewolfConfig.recommended")}</small>}
            </div>
          ))}
        </div>
      </div>
      <AttackChoice onChange={onRule} rules={rules} />
      <div className="ww-core__row">
        <div className="ww-core__label">
          <h4>{t("werewolfConfig.alwaysIn")}</h4>
        </div>
        <div className="ww-core__always">
          {always.map((entry) => (
            <div aria-label={entry.name} className="ww-stat" key={entry.id} role="group">
              <div className="ww-stat__text">
                <strong
                  className={`ww-stat__value${entry.id === "villagers" ? " ww-villagers__number" : ""}`}
                >
                  <WerewolfSymbol id={entry.symbol} size={20} />
                  {entry.value}
                </strong>
                <span className="ww-stat__name">{entry.name}</span>
              </div>
              <ConfigInfo id={entry.id} name={entry.name} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
