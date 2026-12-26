import { Component, createRef, type ContextType, type ReactNode } from "react";
import { CardBack } from "./CardBack";
import { FeedbackContext } from "./FeedbackContext";
import { steppingBack } from "./slideDirection";

interface CardSlideProps {
  /** Which card this is. A new key pushes the old card out and lets the new one come in. */
  readonly cardKey: string | number;
  readonly children: ReactNode;
  /** Whether the card leaves the screen when the whole view is closed; off where something else ends it. */
  readonly leaves?: boolean;
  /** A quiet swipe is heard with every movement; only where no other sound belongs to the same moment. */
  readonly audible?: boolean;
  /**
   * A change of the card turns the old one over like a leaf, its back showing, instead of sliding it away; the
   * cards lie as a pile. Opening and closing the view still slide.
   */
  readonly turns?: boolean;
}

const durationMs = 350;
const timing = { duration: durationMs, easing: "ease-in-out" };
const turnTiming = { duration: 550, easing: "ease-in-out", fill: "forwards" as const };

function at(distance: number) {
  return { translate: `${distance}px 0` };
}

function animates(card: Element | null | undefined): card is HTMLElement {
  if (!(card instanceof HTMLElement) || typeof card.animate !== "function") return false;
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** A picture of a card where it stands now: nobody can press or read it. */
function pictureOf(card: HTMLElement): HTMLElement {
  const { left, top, width, height } = card.getBoundingClientRect();
  const copy = card.cloneNode(true) as HTMLElement;
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("inert", "");
  Object.assign(copy.style, {
    position: "fixed",
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    margin: "0",
    pointerEvents: "none",
  });
  return copy;
}

/** The picture of a card as a leaf, hinged at its left edge, with the back of the card behind it. */
function leafOf(copy: HTMLElement, back: Element): { stage: HTMLElement; leaf: HTMLElement } {
  const stage = document.createElement("div");
  stage.className = "kit-card-turn";
  stage.setAttribute("aria-hidden", "true");
  stage.setAttribute("inert", "");
  const { left, top, width, height } = copy.style;
  Object.assign(stage.style, { left, top, width, height });
  const leaf = document.createElement("div");
  leaf.className = "kit-card-turn__leaf";
  Object.assign(copy.style, { position: "absolute", left: "0", top: "0" });
  copy.classList.add("kit-card-turn__front");
  const behind = back.cloneNode(true) as HTMLElement;
  behind.className = "kit-card-turn__back";
  leaf.append(copy, behind);
  stage.append(leaf);
  return { stage, leaf };
}

/** Empty shells of the elements around a card, so its picture keeps the styles of a screen that is gone. */
function shellAround(holder: HTMLElement, copy: HTMLElement): HTMLElement {
  let shell = copy;
  for (let node: HTMLElement | null = holder; node && node !== document.body;) {
    const around = node.cloneNode(false) as HTMLElement;
    around.removeAttribute("id");
    around.style.display = "contents";
    around.append(shell);
    shell = around;
    node = node.parentElement;
  }
  return shell;
}

/**
 * Cards of every game move by sliding: a card comes in from the right edge of the screen and leaves it to the left,
 * when it changes and when its view opens or closes. Going back slides the other way: with numbers as keys, and after a
 * back button (see `stepBack`). It is a
 * class because the old card has to be copied just before React replaces or removes it. Without animations (or with
 * reduced motion) cards change at once.
 */
export class CardSlide extends Component<CardSlideProps> {
  static override contextType = FeedbackContext;
  declare context: ContextType<typeof FeedbackContext>;

  private readonly holder = createRef<HTMLDivElement>();

  private readonly back = createRef<HTMLDivElement>();

  private swipe() {
    if (this.props.audible) this.context.play("swipe");
  }

  override componentDidMount() {
    const card = this.holder.current?.firstElementChild;
    if (!animates(card)) return;
    this.swipe();
    const { left, right } = card.getBoundingClientRect();
    card.animate([at(steppingBack() ? -right : window.innerWidth - left), at(0)], timing);
  }

  override getSnapshotBeforeUpdate(previous: CardSlideProps): HTMLElement | null {
    const card = this.holder.current?.firstElementChild;
    if (previous.cardKey === this.props.cardKey || !animates(card)) return null;
    // A turned card is turned itself, not the room around it.
    const turned = this.props.turns ? card.querySelector<HTMLElement>(".kit-playing-card") : null;
    return pictureOf(turned ?? card);
  }

  override componentDidUpdate(previous: CardSlideProps, _state: unknown, copy: HTMLElement | null) {
    const holder = this.holder.current;
    const card = holder?.firstElementChild;
    if (!copy || !holder || !(card instanceof HTMLElement)) return;
    const { cardKey, turns } = this.props;
    if (turns && this.back.current) {
      const { stage, leaf } = leafOf(copy, this.back.current);
      holder.append(stage);
      const gone = () => stage.remove();
      const frames = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-172deg)" }];
      void leaf.animate(frames, turnTiming).finished.then(gone, gone);
      return;
    }
    const back =
      steppingBack() ||
      (typeof cardKey === "number" &&
        typeof previous.cardKey === "number" &&
        cardKey < previous.cardKey);
    // Both cards travel the same way, from one edge of the screen to the other, fully visible all the time.
    const { left, right } = card.getBoundingClientRect();
    const toLeftEdge = -right;
    const toRightEdge = window.innerWidth - left;
    this.swipe();
    // Inside the holder, so the copy keeps the styles of its screen.
    holder.append(copy);
    const remove = () => copy.remove();
    const out = copy.animate([at(0), at(back ? toRightEdge : toLeftEdge)], timing);
    void out.finished.then(remove, remove);
    card.animate([at(back ? toLeftEdge : toRightEdge), at(0)], timing);
  }

  override componentWillUnmount() {
    const holder = this.holder.current;
    const card = holder?.firstElementChild;
    if (this.props.leaves === false || !holder || !animates(card)) return;
    const { left, right } = card.getBoundingClientRect();
    const distance = steppingBack() ? window.innerWidth - left : -right;
    const copy = pictureOf(card);
    const shell = shellAround(holder, copy);
    // Only when the view is really gone (React also runs this once as a rehearsal in development).
    queueMicrotask(() => {
      if (holder.isConnected) return;
      this.swipe();
      document.body.append(shell);
      const remove = () => shell.remove();
      void copy.animate([at(0), at(distance)], timing).finished.then(remove, remove);
    });
  }

  override render() {
    return (
      <div className="kit-card-slide" ref={this.holder}>
        {this.props.children}
        {this.props.turns && (
          <div aria-hidden="true" className="kit-card-turn__template" ref={this.back}>
            <CardBack />
          </div>
        )}
      </div>
    );
  }
}
