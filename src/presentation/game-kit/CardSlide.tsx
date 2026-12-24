import { Component, createRef, type ContextType, type ReactNode } from "react";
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
}

const durationMs = 350;
const timing = { duration: durationMs, easing: "ease-in-out" };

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
    return pictureOf(card);
  }

  override componentDidUpdate(previous: CardSlideProps, _state: unknown, copy: HTMLElement | null) {
    const holder = this.holder.current;
    const card = holder?.firstElementChild;
    if (!copy || !holder || !(card instanceof HTMLElement)) return;
    const { cardKey } = this.props;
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
      </div>
    );
  }
}
