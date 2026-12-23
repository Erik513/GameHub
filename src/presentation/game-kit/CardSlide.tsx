import { Component, createRef, type ReactNode } from "react";

interface CardSlideProps {
  /** Which card this is. A new key pushes the old card out and lets the new one come in. */
  readonly cardKey: string | number;
  readonly children: ReactNode;
}

const durationMs = 350;

/**
 * Cards of every game change by sliding: the old one leaves the screen to the left and the new one comes in from the
 * right edge of the screen. With numbers as keys, going back slides the other way. It is a class because the old card
 * has to be copied just before React replaces it. Without animations (or with reduced motion) they change at once.
 */
export class CardSlide extends Component<CardSlideProps> {
  private readonly holder = createRef<HTMLDivElement>();

  override getSnapshotBeforeUpdate(previous: CardSlideProps): HTMLElement | null {
    const card = this.holder.current?.firstElementChild;
    if (previous.cardKey === this.props.cardKey || !(card instanceof HTMLElement)) return null;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (still || typeof card.animate !== "function") return null;
    const { left, top, width, height } = card.getBoundingClientRect();
    const copy = card.cloneNode(true) as HTMLElement;
    // Only a picture of the old card: nobody can press or read it.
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

  override componentDidUpdate(previous: CardSlideProps, _state: unknown, copy: HTMLElement | null) {
    const holder = this.holder.current;
    const card = holder?.firstElementChild;
    if (!copy || !holder || !(card instanceof HTMLElement)) return;
    const { cardKey } = this.props;
    const back =
      typeof cardKey === "number" &&
      typeof previous.cardKey === "number" &&
      cardKey < previous.cardKey;
    // Both cards travel the same way, from one edge of the screen to the other, fully visible all the time.
    const { left, right } = card.getBoundingClientRect();
    const toLeftEdge = -right;
    const toRightEdge = window.innerWidth - left;
    const timing = { duration: durationMs, easing: "ease-in-out" };
    const at = (distance: number) => ({ translate: `${distance}px 0` });
    // Inside the holder, so the copy keeps the styles of its screen.
    holder.append(copy);
    const remove = () => copy.remove();
    const out = copy.animate([at(0), at(back ? toRightEdge : toLeftEdge)], timing);
    void out.finished.then(remove, remove);
    card.animate([at(back ? toLeftEdge : toRightEdge), at(0)], timing);
  }

  override render() {
    return (
      <div className="kit-card-slide" ref={this.holder}>
        {this.props.children}
      </div>
    );
  }
}
