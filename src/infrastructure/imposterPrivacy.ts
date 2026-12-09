/** Covers private material when the app is hidden or loses focus. */
export function onImposterPageHide(cover: () => void): () => void {
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") cover();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", cover);
  window.addEventListener("blur", cover);
  return () => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", cover);
    window.removeEventListener("blur", cover);
  };
}
