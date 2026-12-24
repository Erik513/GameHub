import { useTranslation } from "react-i18next";
import type {
  CardAbilityId,
  NarratorCard as Card,
} from "../../business/games/werewolf/narratorCard";
import { abilityLookOf } from "./abilityLook";
import { VariantMark } from "./VariantMark";
import type { SymbolId } from "./symbols/catalog";
import { slotStyle } from "./symbols/stateLook";
import { WerewolfSymbol } from "./symbols/WerewolfSymbol";

/** The vote: what the upper box shows and what the lower box lets the narrator enter. */
export type VoteProps = NonNullable<NarratorCardProps["votes"]>;

interface NarratorCardProps {
  readonly card: Card;
  /** The ability the narrator has opened (its content is in the lower box). */
  /** The abilities the narrator has chosen (the open one, the healing switch). */
  readonly pressed?: readonly CardAbilityId[];
  /** How many of the spells of the magician are chosen in this step: with one gone, the 2 goes on both buttons. */
  readonly spellsUsed?: number;
  /** The step is done: the buttons no longer invite a tap and only show what was chosen. */
  readonly settled?: boolean;
  /** The narrator has decided: no ability can be tapped any more (the way back opens the decision again). */
  readonly locked?: boolean;
  /**
   * The notes for the narrator at the day (who is silenced, who is wounded): at the nomination all of them stand in this
   * upper box (an exception; in the other views they stand in the lower box).
   */
  readonly notes?: readonly string[];
  /** The heading of the upper box at the day ("Nomination"); the upper box has a heading in every view of the day. */
  readonly heading?: string;
  /**
   * The drunk: a button where the other roles have their abilities opens the window with the true role. The check (and
   * the undo) stand at the script box "show the true role" in the lower box, like at every other role.
   */
  readonly reveal?: {
    readonly label: string;
    /** The window was closed: the next step is the check of the script box (the button is no longer the next step). */
    readonly shown: boolean;
    /** The step is done (the next box is open): the button is switched off. */
    readonly settled: boolean;
    readonly onOpen: () => void;
  };
  /** The script has not reached the decision yet (the witch: the victim is not shown yet): nothing can be pressed. */
  readonly waiting?: boolean;
  /**
   * The ability the narrator asks about now (the witch is asked about the healing potion first, then about the poison):
   * all abilities stay visible, but only this one is framed and can be tapped; "skip" answers the question.
   */
  readonly asked?: readonly string[] | null;
  /**
   * The vote: the nominated people stand one below the other, and the narrator enters how many votes each one got. The
   * number of all votes is fixed (`total`); `sum` is what was entered so far.
   */
  readonly votes?: {
    readonly counts: Readonly<Record<string, number>>;
    readonly names: readonly string[];
    readonly onCount: (name: string, count: number) => void;
    readonly sum: number;
    readonly total: number;
    /** One nominated person: the number is the yes votes, a small label says so. */
    readonly yesLabel?: string;
    /** The line under the rows: how many votes were entered; `complete` when all are there (green). */
    readonly summary: string;
    readonly complete: boolean;
    /** The second vote of the mayor with the double vote: whom it goes to. */
    readonly bonus?: {
      readonly chosen: string | null;
      readonly choices: readonly string[];
      readonly label: string;
      /** The mayor who has the second vote, and the text before his name ("Second vote of"). */
      readonly mayor: string;
      readonly prefix: string;
      readonly noLabel: string;
      readonly onChoose: (candidate: string | null) => void;
      readonly yesLabel: string;
      /** One nominated person: the choice is yes or no (the person is the yes). */
      readonly yesNo: boolean;
    };
    /** The heading of the upper box. */
    readonly heading: string;
    /** Cancel (top right) and confirm (bottom right) stand in the lower box, like at the choice of people. */
    /** The yellow notes for the narrator (the mayor counts twice, the village idiot): shown, not entered, in this box. */
    readonly hints: readonly string[];
    /** The vote ends in a tie (the first time): the check turns into the sign for "vote again". */
    readonly tie: boolean;
    /** One nominated person: what a number of yes votes means (a small table in the lower box). */
    readonly legend?: {
      readonly heading: readonly [string, string];
      readonly rows: readonly {
        readonly range: string;
        readonly result: string;
        readonly kind: "leaves" | "stays" | "tie";
      }[];
    };
    readonly onCancel: () => void;
    readonly onConfirm: () => void;
    readonly canConfirm: boolean;
    /**
     * The vote without numbers (experienced narrator): instead of the rows with numbers the narrator taps the result.
     * One nominated person: leaves, stays, tie; several: the people with the most votes (more than one is a tie).
     */
    readonly result?: {
      /** The instruction above several people; one person needs none, the head of the box already asks. */
      readonly question?: string;
      readonly options: readonly { readonly key: string; readonly label: string }[];
      readonly selected: readonly string[];
      /** Options that cannot be tapped now (a tie the number of votes does not allow). */
      readonly disabled?: readonly string[];
      readonly onChoose: (key: string) => void;
    };
    /** The most votes each nominated person can get (all votes minus his own). */
    readonly max: Readonly<Record<string, number>>;
    /** Who has the majority right now (or the tie, or whether the one nominated person leaves): shown next to the check. */
    readonly leader: string;
  };
  /** The abilities are the next thing to tap: the ones that can be used get a blue frame. */
  readonly next?: boolean;
  /** The role may do nothing: a button "skip" stands next to the abilities (the narrator decides in this box). */
  readonly skip?:
    | {
        readonly disabled: boolean;
        readonly framed: boolean;
        /** The text of the button when it is not "skip" (the holder of the amulet keeps it). */
        readonly label?: string;
        readonly onSkip: () => void;
      }
    | undefined;
  /** Called when the narrator taps an ability that can be used. */
  readonly onAbility?: (id: CardAbilityId) => void;
}

/**
 * The upper box of the narrator view: who is awake (role symbol, name), the effects from outside on them (three
 * slots) and, at the bottom, the abilities of the role as large buttons: green when the narrator can use one now,
 * red when it is used up or not possible.
 */
export function NarratorCard({
  card,
  pressed = [],
  settled = false,
  locked = false,
  notes = [],
  reveal,
  heading,
  votes,
  waiting = false,
  asked = null,
  spellsUsed = 0,
  next = false,
  onAbility,
  skip,
}: NarratorCardProps) {
  const { t } = useTranslation();
  // The upper box always names who wakes up: for the amulet the holder of the amulet (its symbol), with the name and the
  // own role of the person below it.
  const amulet = card.role === "amuletPass";
  const shownRole = (amulet ? "amulet" : card.role) as SymbolId;
  const roleName = amulet
    ? t("werewolfNarrator.card.amuletHolder")
    : t(`werewolfSymbols.items.${shownRole}.name`);
  const isDay = card.role === "day";
  // A cover call is for the drunk who does not know the role: his name stands there (the narrator only).
  const people = card.actors.length > 0 ? card.actors : (card.covered ?? []);
  // The holder of the amulet keeps it (green, left) or passes it on (red, right): the button "keep" comes first.
  const keepFirst = card.role === "amuletPass";
  const skipButton = skip && (
    <button
      className="ww-ability ww-ability--skip"
      data-next={skip.framed || undefined}
      data-state={skip.disabled ? "dim" : undefined}
      disabled={skip.disabled}
      onClick={skip.onSkip}
      type="button"
    >
      {skip.label ?? t("werewolfNarrator.guide.skip")}
    </button>
  );
  return (
    <section
      aria-label={roleName}
      className="ww-role-card"
      data-cover={card.cover}
      data-vote={votes ? true : undefined}
    >
      {/* The vote: every nominated person in a row of their own, the votes entered on the right. */}
      {votes && (
        <>
          {/* The upper box only shows: the heading, what the narrator has to keep in mind, the votes counted so far. */}
          <strong className="ww-vote__heading">{votes.heading}</strong>
          <div className="ww-vote__hints">
            {votes.hints.map((hint) => (
              <span className="ww-guide__victim" key={hint}>
                {hint}
              </span>
            ))}
          </div>
          {/* One nominated person: the table of the lower box says what the yes votes mean, no sum is needed. */}
          {votes.names.length > 1 && !votes.result && (
            <span className="ww-guide__chosen ww-vote__sum" data-complete={votes.complete}>
              {votes.summary}
            </span>
          )}
        </>
      )}
      {/* The day is no role: without a person (the vote has the nominated one) there is no head at all. */}
      {!votes && (!isDay || card.actors.length > 0) && (
        <header className="ww-role-card__head">
          {!isDay && (
            <span
              className="ww-role-card__role"
              data-amulet={card.effects.includes("amulet") || undefined}
              data-drunk={card.effects.includes("drunk") || undefined}
            >
              <WerewolfSymbol id={shownRole} size={40} />
            </span>
          )}
          <span className="ww-role-card__who">
            {isDay ? <strong>{card.actors.join(", ")}</strong> : <strong>{roleName}</strong>}
            {!isDay && card.variant && (
              <small className="ww-role-card__variant">
                <VariantMark decorative variant={card.variant} />
                {t(`werewolfNarrator.variant.${card.variant}`)}
              </small>
            )}
            {!isDay && people.length > 0 && (
              <small>
                {people.join(", ")}
                {amulet && card.holderRole
                  ? ` (${t(`werewolfSymbols.items.${card.holderRole as SymbolId}.name`)})`
                  : ""}
              </small>
            )}
          </span>
          {/* Only the effects there are get a slot: a line under the symbol and the name, from the left. */}
          {card.effects.length > 0 && !(isDay && card.actors.length === 0) && (
            <ul aria-label={t("werewolfNarrator.card.effects")} className="ww-role-card__slots">
              {card.effects.map((effect) => (
                <li
                  className="ww-role-card__slot ww-slot"
                  data-effect={effect}
                  key={effect}
                  style={slotStyle(effect)}
                >
                  <WerewolfSymbol
                    id={effect}
                    label={t(`werewolfSymbols.items.${effect}.name`)}
                    size={22}
                  />
                </li>
              ))}
            </ul>
          )}
        </header>
      )}
      {/* The day: the heading on top, below it the notes (new ones are added below the old ones), then the buttons. */}
      {!votes && isDay && (
        <div className="ww-role-card__top">
          {heading && <strong className="ww-vote__heading">{heading}</strong>}
          {notes.length > 0 && (
            <div className="ww-role-card__notes">
              {notes.map((note) => (
                <span className="ww-guide__victim" key={note}>
                  {note}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {reveal && (
        <div className="ww-role-card__abilities ww-role-card__reveal">
          <button
            className="ww-ability"
            data-next={(!reveal.settled && !reveal.shown) || undefined}
            data-state={reveal.settled ? "dim" : "ready"}
            disabled={reveal.settled}
            onClick={reveal.onOpen}
            type="button"
          >
            <span className="ww-ability__symbol">
              <WerewolfSymbol id="drunk" ring size={24} />
            </span>
            <span className="ww-ability__name">{reveal.label}</span>
          </button>
        </div>
      )}
      {card.abilities.length > 0 && (
        <div className="ww-role-card__abilities" data-keep-first={keepFirst || undefined}>
          {keepFirst && skipButton}
          {card.abilities.map((ability) => {
            const name = t(`werewolfNarrator.ability.${ability.id}`);
            // The spells that are left in this step (the magician): the ones used in this step are gone, but only for now.
            const remaining = ability.count === undefined ? undefined : ability.count - spellsUsed;
            const exhausted =
              remaining !== undefined && remaining <= 0 && !pressed.includes(ability.id);
            // Used up for good (the logic says so) is grey and struck through; no spell left in this step (or not possible
            // because of the situation) is amber and dashed; "dim" is not the turn of the ability.
            // Used in this step, and the question about it is answered (or the step is done).
            const spent =
              pressed.includes(ability.id) &&
              (settled || locked || (asked !== null && !asked.includes(ability.id)));
            const abilityState = abilityLookOf(
              ability,
              exhausted,
              locked || waiting || (asked !== null && !asked.includes(ability.id)),
              spent,
            );
            return (
              <button
                aria-label={`${name}: ${t(
                  ability.available
                    ? "werewolfNarrator.card.ready"
                    : "werewolfNarrator.card.unavailable",
                )}`}
                aria-pressed={pressed.includes(ability.id)}
                className="ww-ability"
                data-available={ability.available}
                // Once the narrator has decided the abilities look used up (neutral); "reset" makes them green again.
                // Four states: ready (green), used up for good (grey, struck through), not possible now because of the
                // situation (amber, dashed) and "dim": it is not the turn of this ability (a different question is asked,
                // the script has not got there, the decision is made); "reset" brings it back.
                data-state={abilityState}
                // An ability that cannot be used is asked as well: it gets a thinner frame.
                data-next={
                  // The frame says what the role could decide in theory now, the look of the button what is possible in
                  // practice: an ability that is used up (dark) but asked now keeps the thin frame.
                  (asked === null ? next : asked.includes(ability.id)) && !settled && !waiting
                    ? ability.available && !exhausted
                      ? "full"
                      : "thin"
                    : undefined
                }
                data-settled={settled || undefined}
                disabled={
                  !ability.available ||
                  locked ||
                  waiting ||
                  (asked !== null && !asked.includes(ability.id)) ||
                  exhausted
                }
                key={ability.id}
                onClick={() => onAbility?.(ability.id)}
                type="button"
              >
                <span className="ww-ability__symbol">
                  <WerewolfSymbol id={ability.symbol} ring size={24} />
                </span>
                <span className="ww-ability__name">{name}</span>
                {/* The 2 stands on both buttons only while both spells are there; with one left there is no number at all. */}
                {ability.count === 2 && spellsUsed === 0 && (
                  <span className="ww-ability__count">2</span>
                )}
              </button>
            );
          })}
          {!keepFirst && skipButton}
        </div>
      )}
    </section>
  );
}
