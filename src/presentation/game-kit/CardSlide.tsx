import { Component, createRef, type ReactNode } from "react";

interface CardSlideProps {
  /** Which card this is. A new key pushes the old card out and lets the new one come in. */
  readonly cardKey: string | number;
  readonly children: ReactNode;
}

const durationMs = 280;

/**
 * Cards of every game change by sliding: the old one leaves to the left and the new one comes from the right. With
 * numbers as keys, going back slides the other way. It is a class because the old card has to be copied just before
 * React replaces it. Without animations (or with reduced motion) the cards change at once.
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
    const side = back ? 1 : -1;
    const timing = { duration: durationMs, easing: "ease-in-out" };
    const at = (percent: number, opacity: number) => ({ translate: `${percent}% 0`, opacity });
    // Inside the holder, so the copy keeps the styles of its screen.
    holder.append(copy);
    const remove = () => copy.remove();
    void copy.animate([at(0, 1), at(side * 105, 0)], timing).finished.then(remove, remove);
    card.animate([at(-side * 105, 0), at(0, 1)], timing);
  }

  override render() {
    return (
      <div className="kit-card-slide" ref={this.holder}>
        {this.props.children}
      </div>
    );
  }
}
