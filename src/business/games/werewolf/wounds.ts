import type { WerewolfState } from "./stateMachine";

export type WoundCause = "wolves" | "witchPoison" | "magicianKill" | "hunter";

/**
 * The tough guy survives an attack until the end of the following night. His toughness is a bodily trait, not an ability he
 * has to use: it works also while he is the drunk who does not know his role yet (decision of the client, 2026-11-29).
 */
export function delaysToughGuyAttack(
  state: Pick<WerewolfState, "settings">,
  target: { readonly name: string; readonly role: string },
  cause: WoundCause,
): boolean {
  return (
    target.role === "toughGuy" && (cause === "wolves" || state.settings.toughGuy === "anyAttack")
  );
}
