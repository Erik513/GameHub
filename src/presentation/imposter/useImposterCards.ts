import { useCallback, useEffect, useState } from "react";
import { selectNewImposterCards } from "../../business/games/imposter/cardExchange";
import {
  imposterWordKey,
  validateImposterCard,
  type CustomImposterCard,
  type ImposterCardDraft,
  type ImposterCardRepository,
} from "../../business/games/imposter/customCards";

export type ImposterCardResult = "ok" | "exists" | "invalid" | "storage";

/** The player's own cards: loaded from the storage, changed one at a time, and checked before they are saved. */
export function useImposterCards(repository: ImposterCardRepository | undefined) {
  const [cards, setCards] = useState<readonly CustomImposterCard[]>([]);

  useEffect(() => {
    if (!repository) return;
    let active = true;
    void repository.list().then(
      (saved) => {
        if (active) setCards(saved);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [repository]);

  const taken = useCallback(
    (card: ImposterCardDraft, exceptId?: number) =>
      cards.some(
        (other) =>
          other.id !== exceptId &&
          other.language === card.language &&
          imposterWordKey(other.word, other.language) === imposterWordKey(card.word, card.language),
      ),
    [cards],
  );

  async function add(draft: ImposterCardDraft): Promise<ImposterCardResult> {
    const card = validateImposterCard(draft);
    if (!card) return "invalid";
    if (taken(card)) return "exists";
    if (!repository) return "storage";
    try {
      const id = await repository.add(card);
      setCards((current) => [...current, { ...card, id }]);
      return "ok";
    } catch {
      return "storage";
    }
  }

  async function update(id: number, draft: ImposterCardDraft): Promise<ImposterCardResult> {
    const card = validateImposterCard(draft);
    if (!card) return "invalid";
    if (taken(card, id)) return "exists";
    if (!repository) return "storage";
    try {
      if (!(await repository.update(id, card))) return "storage";
      setCards((current) => current.map((other) => (other.id === id ? { ...card, id } : other)));
      return "ok";
    } catch {
      return "storage";
    }
  }

  /** Saves the cards that are new and tells how many there were. */
  async function addAll(drafts: readonly ImposterCardDraft[]): Promise<number | "storage"> {
    if (!repository) return "storage";
    const additions = selectNewImposterCards(drafts, cards);
    try {
      const saved: CustomImposterCard[] = [];
      for (const card of additions) saved.push({ ...card, id: await repository.add(card) });
      setCards((current) => [...current, ...saved]);
      return saved.length;
    } catch {
      // What was saved before the failure is read from the storage again.
      void repository.list().then(setCards, () => undefined);
      return "storage";
    }
  }

  async function remove(id: number): Promise<ImposterCardResult> {
    if (!repository) return "storage";
    try {
      await repository.remove(id);
      setCards((current) => current.filter((other) => other.id !== id));
      return "ok";
    } catch {
      return "storage";
    }
  }

  return { cards, add, addAll, update, remove };
}
