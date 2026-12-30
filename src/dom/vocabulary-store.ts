import {
  VOCABULARY_KEY,
  VOCABULARY_VERSION,
  clearHistory,
  createCustomList,
  deleteCustomList,
  deleteSavedWord,
  findSaved,
  parseVocabulary,
  recordLookup,
  removeWordFromList,
  renameCustomList,
  saveVocabularyWord,
  setHistoryPaused,
  updateSavedWord,
  addWordToList,
  type LookupSnapshot,
  type SaveWordInput,
  type SaveWordOptions,
  type SaveWordOutcome,
  type SavedWordPatch,
  type VocabularyState,
} from "../core/vocabulary";
import type { StorageArea } from "./site-store";

export interface VocabularyStore {
  get(): Promise<VocabularyState>;
  recordLookup(lookup: LookupSnapshot, hoveredAt?: number): Promise<VocabularyState>;
  saveWord(input: SaveWordInput, options?: SaveWordOptions): Promise<SaveWordOutcome>;
  isSaved(word: string, reading: string): Promise<boolean>;
  setHistoryPaused(paused: boolean): Promise<VocabularyState>;
  clearHistory(): Promise<VocabularyState>;
  updateSavedWord(
    word: string,
    reading: string,
    patch: SavedWordPatch,
  ): Promise<VocabularyState>;
  deleteSavedWord(word: string, reading: string): Promise<VocabularyState>;
  addWordToList(listId: string, word: string, reading: string): Promise<VocabularyState>;
  removeWordFromList(listId: string, word: string, reading: string): Promise<VocabularyState>;
  createCustomList(name: string, id: string): Promise<VocabularyState>;
  renameCustomList(id: string, name: string): Promise<VocabularyState>;
  deleteCustomList(id: string): Promise<VocabularyState>;
}

export function createVocabularyStore(storage: StorageArea): VocabularyStore {
  let queue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async function read(): Promise<VocabularyState> {
    const stored = await storage.get(VOCABULARY_KEY);
    return parseVocabulary(stored[VOCABULARY_KEY]);
  }

  async function write(state: VocabularyState): Promise<VocabularyState> {
    await storage.set({
      [VOCABULARY_KEY]: { ...state, version: VOCABULARY_VERSION },
    });
    return state;
  }

  function mutate(
    mutator: (state: VocabularyState) => VocabularyState,
  ): Promise<VocabularyState> {
    return enqueue(async () => {
      const current = await read();
      const next = mutator(current);
      if (next === current) return current;
      return write(next);
    });
  }

  return {
    get() {
      return enqueue(read);
    },
    recordLookup(lookup, hoveredAt = Date.now()) {
      return mutate((state) => recordLookup(state, lookup, hoveredAt));
    },
    saveWord(input, options = {}) {
      return enqueue(async () => {
        const current = await read();
        const outcome = saveVocabularyWord(current, input, options);
        if (outcome.state === current) return outcome;
        const state = await write(outcome.state);
        return { ...outcome, state };
      });
    },
    async isSaved(word, reading) {
      return enqueue(async () => findSaved(await read(), word, reading) !== undefined);
    },
    setHistoryPaused(paused) {
      return mutate((state) => setHistoryPaused(state, paused));
    },
    clearHistory() {
      return mutate(clearHistory);
    },
    updateSavedWord(word, reading, patch) {
      return mutate((state) => updateSavedWord(state, word, reading, patch));
    },
    deleteSavedWord(word, reading) {
      return mutate((state) => deleteSavedWord(state, word, reading));
    },
    addWordToList(listId, word, reading) {
      return mutate((state) => addWordToList(state, listId, word, reading));
    },
    removeWordFromList(listId, word, reading) {
      return mutate((state) => removeWordFromList(state, listId, word, reading));
    },
    createCustomList(name, id) {
      return mutate((state) => createCustomList(state, name, id));
    },
    renameCustomList(id, name) {
      return mutate((state) => renameCustomList(state, id, name));
    },
    deleteCustomList(id) {
      return mutate((state) => deleteCustomList(state, id));
    },
  };
}
