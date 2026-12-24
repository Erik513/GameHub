const timing = { duration: 180, easing: "ease-out" };

function animates(element: HTMLElement): boolean {
  if (typeof element.animate !== "function") return false;
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Lets a window appear gently and returns what lets it go again. Closing removes the window at once, so a picture of it
 * fades out in its place; nobody can press or read that picture.
 */
export function fadeWindow(backdrop: HTMLElement | null): (() => void) | undefined {
  if (!backdrop || !animates(backdrop)) return undefined;
  backdrop.animate([{ opacity: 0 }, { opacity: 1 }], timing);
  backdrop.firstElementChild?.animate([{ scale: 0.96 }, { scale: 1 }], timing);
  return () => {
    const picture = backdrop.cloneNode(true) as HTMLElement;
    picture.setAttribute("aria-hidden", "true");
    picture.setAttribute("inert", "");
    picture.style.pointerEvents = "none";
    for (const element of picture.querySelectorAll("[id]")) element.removeAttribute("id");
    // Only when the window is really gone (React also runs this once as a rehearsal in development).
    queueMicrotask(() => {
      if (backdrop.isConnected) return;
      document.body.append(picture);
      const remove = () => picture.remove();
      void picture.animate([{ opacity: 1 }, { opacity: 0 }], timing).finished.then(remove, remove);
    });
  };
}
