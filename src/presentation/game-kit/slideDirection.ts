/**
 * Which way cards move. A button that steps back announces it just before; a card that appears or goes away in the same
 * moment then moves the other way round, so going back looks like the step forward in reverse.
 */
let back = false;

export function stepBack(): void {
  back = true;
  // Only for what the tap itself changes: React shows that before the next task.
  window.setTimeout(() => (back = false), 0);
}

export function steppingBack(): boolean {
  return back;
}
