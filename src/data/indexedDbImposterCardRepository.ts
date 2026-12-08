import {
  imposterWordKey,
  validateImposterCard,
  type CustomImposterCard,
  type ImposterCardDraft,
  type ImposterCardRepository,
} from "../business/games/imposter/customCards";

const storeName = "cards";

function storedCard(draft: ImposterCardDraft) {
  const card = validateImposterCard(draft);
  if (!card) throw new TypeError("Invalid custom Imposter card.");
  return { ...card, wordKey: imposterWordKey(card.word, card.language) };
}

/** A separate database keeps the existing Taboo database and its schema independent. */
export class IndexedDbImposterCardRepository implements ImposterCardRepository {
  constructor(
    private readonly factory: IDBFactory = globalThis.indexedDB,
    private readonly databaseName = "gamehub-imposter",
  ) {}

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = this.factory.open(this.databaseName, 1);
      let blocked = false;
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(storeName, {
          autoIncrement: true,
          keyPath: "id",
        });
        store.createIndex("uniqueWord", ["language", "wordKey"], { unique: true });
      };
      request.onblocked = () => {
        blocked = true;
        reject(new Error("Imposter storage upgrade is blocked."));
      };
      request.onerror = () =>
        reject(request.error ?? new Error("Could not open Imposter storage."));
      request.onsuccess = () => {
        const database = request.result;
        if (blocked) {
          database.close();
          return;
        }
        database.onversionchange = () => database.close();
        resolve(database);
      };
    });
  }

  private async transact<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore, result: (value: T) => void) => void,
  ): Promise<T> {
    const database = await this.open();
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = database.transaction(storeName, mode);
        let value: T;
        tx.oncomplete = () => resolve(value);
        tx.onabort = () => reject(tx.error ?? new Error("Imposter card transaction aborted."));
        operation(tx.objectStore(storeName), (result) => {
          value = result;
        });
      });
    } finally {
      database.close();
    }
  }

  list(): Promise<readonly CustomImposterCard[]> {
    return this.transact("readonly", (store, result) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const cards = request.result as CustomImposterCard[];
        result(cards.map(({ id, word, clue, language }) => ({ id, word, clue, language })));
      };
    });
  }

  async add(draft: ImposterCardDraft): Promise<number> {
    const card = storedCard(draft);
    return this.transact("readwrite", (store, result) => {
      const request = store.add(card);
      request.onsuccess = () => result(request.result as number);
    });
  }

  async update(id: number, draft: ImposterCardDraft): Promise<boolean> {
    const card = storedCard(draft);
    return this.transact("readwrite", (store, result) => {
      const existing = store.getKey(id);
      existing.onsuccess = () => {
        if (existing.result === undefined) {
          result(false);
          return;
        }
        const update = store.put({ ...card, id });
        update.onsuccess = () => result(true);
      };
    });
  }

  remove(id: number): Promise<void> {
    return this.transact("readwrite", (store, result) => {
      const request = store.delete(id);
      request.onsuccess = () => result();
    });
  }
}
