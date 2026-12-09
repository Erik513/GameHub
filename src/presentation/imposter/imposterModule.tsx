import type { ImposterCardRepository } from "../../business/games/imposter/customCards";
import type { GameModule } from "../gameModule";
import { ImposterGame } from "./ImposterGame";

/** Wires Imposter for the composition root. */
export function createImposterModule(
  options: { readonly repository?: ImposterCardRepository } = {},
): GameModule {
  return {
    id: "imposter",
    Screen: (props) => <ImposterGame {...props} repository={options.repository} />,
  };
}
