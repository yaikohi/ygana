import { describe, expect, it } from "vitest";
import {
  VOCABULARY_KEY,
  VOCABULARY_VERSION,
  dayListId,
  type LookupSnapshot,
} from "../../src/core/vocabulary";
import type { StorageArea } from "../../src/dom/site-store";
import { createVocabularyStore } from "../../src/dom/vocabulary-store";

function memoryStorage(initial: Record<string, unknown> = {}) {
  const data: Record<string, unknown> = { ...initial };
  const storage: StorageArea = {
    async get(key) {
      return { [key]: data[key] };
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
  return { storage, data };
}

const lookup: LookupSnapshot = {
  word: "情報",
  reading: "じょうほう",
  meanings: ["information", "news"],
  sentence: "情報を読む。",
  sourceTitle: "Example",
  sourceUrl: "https://example.com/",
};

const hoveredAt = new Date(2026, 1, 5, 9).getTime();

describe("vocabulary store", () => {
  it("reads defaults without writing and persists lookups under the vocabulary key", async () => {
    const { storage, data } = memoryStorage();
    const store = createVocabularyStore(storage);
    const initial = await store.get();
    expect(initial.version).toBe(VOCABULARY_VERSION);
    expect(initial.history).toEqual([]);
    expect(data).toEqual({});

    await store.recordLookup(lookup, hoveredAt);
    const stored = data[VOCABULARY_KEY] as Record<string, unknown>;
    expect(stored.version).toBe(VOCABULARY_VERSION);
    expect(await createVocabularyStore(storage).get()).toEqual(
      expect.objectContaining({ history: [expect.objectContaining({ ...lookup, hoveredAt })] }),
    );
  });

  it("pauses and resumes history while still allowing saves", async () => {
    const { storage } = memoryStorage();
    const store = createVocabularyStore(storage);
    await store.recordLookup(lookup, hoveredAt);
    await store.setHistoryPaused(true);
    await store.recordLookup({ ...lookup, word: "今日", reading: "きょう" }, hoveredAt + 1);
    expect((await store.get()).history).toHaveLength(1);

    const outcome = await store.saveWord({ ...lookup, hoveredAt });
    expect(outcome.status).toBe("created");
    expect(await store.isSaved("情報", "じょうほう")).toBe(true);
    expect((await store.get()).history).toHaveLength(1);

    await store.setHistoryPaused(false);
    await store.recordLookup({ ...lookup, word: "今日", reading: "きょう" }, hoveredAt + 2);
    expect((await store.get()).history).toHaveLength(2);
  });

  it("clears history without touching saved words or lists", async () => {
    const { storage } = memoryStorage();
    const store = createVocabularyStore(storage);
    await store.createCustomList("JLPT", "custom:jlpt");
    await store.recordLookup(lookup, hoveredAt);
    await store.saveWord({ ...lookup, hoveredAt }, { listIds: ["custom:jlpt"] });
    const cleared = await store.clearHistory();
    expect(cleared.history).toEqual([]);
    expect(cleared.saved).toHaveLength(1);
    expect(cleared.lists.map((list) => list.id).sort()).toEqual(
      ["custom:jlpt", dayListId("2026-02-05")].sort(),
    );
  });

  it("returns duplicate outcomes without writing and persists explicit resolutions", async () => {
    const { storage, data } = memoryStorage();
    const store = createVocabularyStore(storage);
    await store.saveWord({ ...lookup, hoveredAt, savedAt: hoveredAt });
    const before = structuredClone(data[VOCABULARY_KEY]);
    const duplicate = await store.saveWord({
      ...lookup,
      sentence: "新しい文。",
      hoveredAt: hoveredAt + 1000,
      savedAt: hoveredAt + 1000,
    });
    expect(duplicate.status).toBe("duplicate");
    expect(data[VOCABULARY_KEY]).toEqual(before);

    const replaced = await store.saveWord(
      {
        ...lookup,
        sentence: "新しい文。",
        sourceTitle: "Other",
        hoveredAt: hoveredAt + 1000,
        savedAt: hoveredAt + 1000,
      },
      { decision: "replace" },
    );
    expect(replaced.status).toBe("saved");
    expect((await store.get()).saved[0]?.sentence).toBe("新しい文。");
  });

  it("updates context, list membership, and deletes saved words while keeping history", async () => {
    const { storage } = memoryStorage();
    const store = createVocabularyStore(storage);
    await store.recordLookup(lookup, hoveredAt);
    await store.saveWord({ ...lookup, hoveredAt });
    await store.createCustomList("Review", "custom:review");
    await store.addWordToList("custom:review", "情報", "じょうほう");
    await store.addWordToList("missing", "情報", "じょうほう");
    await store.renameCustomList("custom:review", "N2");
    await store.updateSavedWord("情報", "じょうほう", {
      sentence: "編集した文。",
      sourceTitle: "",
      sourceUrl: "",
    });
    expect(await store.get()).toMatchObject({
      saved: [
        expect.objectContaining({
          sentence: "編集した文。",
          sourceTitle: "",
          sourceUrl: "",
        }),
      ],
      lists: expect.arrayContaining([
        expect.objectContaining({ id: "custom:review", name: "N2" }),
      ]),
    });

    await store.removeWordFromList("custom:review", "情報", "じょうほう");
    expect((await store.get()).lists.find((list) => list.id === "custom:review")?.keys).toEqual(
      [],
    );
    const withMembership = await store.addWordToList("custom:review", "情報", "じょうほう");
    expect(withMembership.lists.find((list) => list.id === "custom:review")?.keys).toEqual([
      "情報\u0000じょうほう",
    ]);

    const deleted = await store.deleteSavedWord("情報", "じょうほう");
    expect(deleted.saved).toEqual([]);
    expect(deleted.history).toHaveLength(1);
    expect(deleted.lists.some((list) => list.kind === "day")).toBe(false);
    expect(deleted.lists.find((list) => list.id === "custom:review")?.keys).toEqual([]);

    await store.deleteCustomList("custom:review");
    expect((await store.get()).lists).toEqual([]);
  });

  it("serializes concurrent mutations so all writes are preserved", async () => {
    const { storage } = memoryStorage();
    const store = createVocabularyStore(storage);
    await Promise.all([
      store.recordLookup(lookup, hoveredAt),
      store.recordLookup({ ...lookup, word: "今日", reading: "きょう" }, hoveredAt + 1),
      store.createCustomList("One", "custom:one"),
    ]);
    const state = await store.get();
    expect(state.history).toHaveLength(2);
    expect(state.lists.map((list) => list.name)).toEqual(["One"]);
  });
});
