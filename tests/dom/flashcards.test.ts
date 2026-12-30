import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VOCABULARY_KEY, dayListId, type LookupSnapshot } from "../../src/core/vocabulary";
import type { StorageArea } from "../../src/dom/site-store";
import { mountFlashcards, type FlashcardsRuntime } from "../../src/dom/flashcards";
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
  sourceUrl: "https://example.com/article",
};

const day = new Date(2026, 1, 5, 9).getTime();

function setup(surface: "quick" | "manager", initial?: Record<string, unknown>) {
  const { storage, data } = memoryStorage(initial);
  const store = createVocabularyStore(storage);
  const download = vi.fn<(filename: string, text: string) => void>();
  const openManager = vi.fn();
  const root = document.createElement("div");
  document.body.append(root);
  const runtime: FlashcardsRuntime = {
    store,
    surface,
    openManager,
    download,
    now: () => day + 3600_000,
  };
  const controller = mountFlashcards(root, runtime);
  return { root, runtime, store, download, openManager, controller, data };
}

function click(element: Element | null | undefined): void {
  if (!element) throw new Error("missing element");
  element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

describe("flashcards surface", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("shows recent history with saved indicators and saves into the encounter day and custom lists", async () => {
    const { root, store, data } = setup("quick");
    await store.createCustomList("JLPT", "custom:jlpt");
    await store.recordLookup(lookup, day);
    await store.recordLookup(
      { ...lookup, word: "今日", reading: "きょう", sentence: "今日は晴れ。" },
      day - 86400_000,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    document.body.innerHTML = "";
    const second = setup("quick", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(second.root.textContent).toContain("Recent history");
    expect(second.root.querySelectorAll(".fc-history-item")).toHaveLength(2);
    const customCheckbox = second.root.querySelector<HTMLInputElement>(
      'input[data-save-list="custom:jlpt"]',
    );
    expect(customCheckbox).not.toBeNull();
    if (!customCheckbox) throw new Error("missing custom list checkbox");
    customCheckbox.checked = true;
    customCheckbox.dispatchEvent(new Event("change", { bubbles: true }));

    const firstItem = second.root.querySelector<HTMLElement>('.fc-history-item[data-word="情報"]');
    const saveButton = firstItem?.querySelector<HTMLButtonElement>('[data-action="save-history"]');
    click(saveButton);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(second.root.textContent).toContain("Saved to Flashcards.");
    expect(second.root.querySelector(".fc-saved-badge")?.textContent).toBe("Saved");
    const savedState = await second.store.get();
    expect(savedState.saved).toHaveLength(1);
    expect(savedState.saved[0]?.encounterDate).toBe("2026-02-05");
    expect(savedState.lists.find((list) => list.id === "custom:jlpt")?.keys).toEqual([
      "情報\u0000じょうほう",
    ]);
    expect(savedState.lists.find((list) => list.id === dayListId("2026-02-05"))?.keys).toHaveLength(
      1,
    );
    expect(root).not.toBe(second.root);
  });

  it("pauses and clears history without removing saved words", async () => {
    const { root, store } = setup("quick");
    await store.recordLookup(lookup, day);
    await store.saveWord({ ...lookup, hoveredAt: day });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const storageSnapshot = await store.get();
    const data = { [VOCABULARY_KEY]: storageSnapshot };
    document.body.innerHTML = "";
    const second = setup("quick", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const pause = second.root.querySelector<HTMLButtonElement>("#fc-pause-history");
    expect(pause?.textContent).toBe("Pause history");
    click(pause);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(second.root.querySelector<HTMLButtonElement>("#fc-pause-history")?.textContent).toBe(
      "Resume history",
    );
    expect(second.root.textContent).toContain("History is paused");

    click(second.root.querySelector("#fc-pause-history"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    click(second.root.querySelector("#fc-clear-history"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const cleared = await second.store.get();
    expect(cleared.history).toEqual([]);
    expect(cleared.saved).toHaveLength(1);
    expect(cleared.lists.some((list) => list.kind === "day")).toBe(true);
    expect(second.root.textContent).toContain("History cleared. Saved words and lists were kept.");
    expect(root).toBeDefined();
  });

  it("handles duplicate Keep existing, Replace, and Cancel from the quick surface", async () => {
    const { root, store } = setup("quick", {});
    await store.saveWord({ ...lookup, hoveredAt: day, savedAt: day });
    await store.recordLookup(
      {
        ...lookup,
        sentence: "新しい文。",
        sourceTitle: "Other",
        sourceUrl: "https://other.example/",
      },
      day + 86400_000,
    );
    const data = { [VOCABULARY_KEY]: await store.get() };
    document.body.innerHTML = "";
    const second = setup("quick", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const saveAgain = second.root.querySelector<Element>(
      '.fc-history-item [data-action="save-history"]',
    );
    click(saveAgain);
    await new Promise((resolve) => setTimeout(resolve, 0));
    let dialog = second.root.querySelector(".fc-dialog");
    expect(dialog?.textContent).toContain("Existing");
    expect(dialog?.textContent).toContain("情報を読む。");
    expect(dialog?.textContent).toContain("Incoming");
    expect(dialog?.textContent).toContain("新しい文。");

    click(dialog?.querySelector('[data-decision="cancel"]') ?? null);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(await second.store.get()).toEqual(await store.get());
    expect((await second.store.get()).saved[0]?.sentence).toBe(lookup.sentence);
    expect(second.root.querySelector(".fc-dialog")).toBeNull();

    click(second.root.querySelector('.fc-history-item [data-action="save-history"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    click(second.root.querySelector('.fc-dialog [data-decision="keep"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await second.store.get()).saved[0]?.sentence).toBe(lookup.sentence);
    expect((await second.store.get()).lists.some((list) => list.kind === "day")).toBe(true);

    click(second.root.querySelector('.fc-history-item [data-action="save-history"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    click(second.root.querySelector('.fc-dialog [data-decision="replace"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await second.store.get()).saved[0]?.sentence).toBe("新しい文。");
    expect(root).toBeDefined();
  });

  it("focuses the duplicate dialog and cancels on Escape", async () => {
    const { root, store } = setup("quick", {});
    await store.saveWord({ ...lookup, hoveredAt: day, savedAt: day });
    await store.recordLookup(
      {
        ...lookup,
        sentence: "新しい文。",
        sourceTitle: "Other",
        sourceUrl: "https://other.example/",
      },
      day + 86400_000,
    );
    const data = { [VOCABULARY_KEY]: await store.get() };
    document.body.innerHTML = "";
    const second = setup("quick", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    click(second.root.querySelector('.fc-history-item [data-action="save-history"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    const dialog = second.root.querySelector(".fc-dialog");
    expect(dialog).not.toBeNull();
    expect(document.activeElement?.closest(".fc-dialog")).toBe(dialog);
    expect(document.activeElement?.getAttribute("data-decision")).toBe("keep");

    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(second.root.querySelector(".fc-dialog")).toBeNull();
    expect((await second.store.get()).saved[0]?.sentence).toBe(lookup.sentence);
    expect(root).toBeDefined();
  });

  it("opens the full manager, exports TSV to the preview and download, and shows empty history", async () => {
    const { root, store, openManager, download } = setup("quick", {});
    await store.saveWord(
      {
        ...lookup,
        sentence: "情報を読む。",
        hoveredAt: day,
      },
      {},
    );
    const second = setup("quick", { [VOCABULARY_KEY]: await store.get() });
    await new Promise((resolve) => setTimeout(resolve, 0));

    const open = second.root.querySelector<HTMLButtonElement>("#open-flashcards-manager");
    expect(open?.textContent).toBe("Open full manager");
    click(open);
    expect(second.openManager).toHaveBeenCalledTimes(1);

    const exportButton = second.root.querySelector<HTMLButtonElement>("#fc-export-button");
    click(exportButton);
    const output = second.root.querySelector<HTMLTextAreaElement>("#fc-export-output");
    expect(output?.value).toBe(
      "情報\tじょうほう\tinformation; news\t<b>情報</b>を読む。\tExample — https://example.com/article\t2026-02-05",
    );
    expect(second.download).toHaveBeenCalledWith("ygana-flashcards.tsv", output?.value);
    expect(second.root.textContent).toContain("Exported 1 word.");
    expect(openManager).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
    expect(root).toBeDefined();
  });

  it("manages custom lists, membership, context edits, saved removal, and grouped history in the manager", async () => {
    const { root, store } = setup("manager");
    await store.saveWord({ ...lookup, hoveredAt: day, savedAt: day });
    await store.recordLookup(lookup, day);
    await store.recordLookup(
      { ...lookup, word: "今日", reading: "きょう", sentence: "今日は晴れ。" },
      day - 86400_000,
    );
    const data = { [VOCABULARY_KEY]: await store.get() };
    document.body.innerHTML = "";
    const second = setup("manager", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(second.root.querySelector(".fc-manager-header h1")?.textContent).toBe(
      "Ygana Flashcards",
    );
    expect(second.root.querySelectorAll(".fc-history-day")).toHaveLength(2);
    expect(
      second.root.querySelector('.fc-history-day[data-day="2026-02-05"] .fc-card'),
    ).not.toBeNull();

    const newListInput = second.root.querySelector<HTMLInputElement>("#fc-new-list-name");
    if (!newListInput) throw new Error("missing list input");
    newListInput.value = "N3";
    click(second.root.querySelector("#fc-create-list"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(
      second.root.querySelector<HTMLInputElement>('.fc-list-row[data-list="custom:"]'),
    ).toBeNull();
    const listRow = [...second.root.querySelectorAll<HTMLElement>(".fc-list-row")].find(
      (row) => row.querySelector<HTMLInputElement>("input[data-list-name]")?.value === "N3",
    );
    expect(listRow).toBeDefined();
    const listId = listRow?.dataset.list ?? "";
    expect(listId.startsWith("custom:")).toBe(true);

    const membership = second.root.querySelector<HTMLInputElement>(
      `.fc-saved-item[data-word="情報"] input[data-membership="${listId}"]`,
    );
    if (!membership) throw new Error("missing membership checkbox");
    membership.checked = true;
    membership.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await second.store.get()).lists.find((list) => list.id === listId)?.keys).toEqual([
      "情報\u0000じょうほう",
    ]);

    const sentence = second.root.querySelector<HTMLTextAreaElement>(
      '.fc-saved-item[data-word="情報"] [data-edit-sentence]',
    );
    const title = second.root.querySelector<HTMLInputElement>(
      '.fc-saved-item[data-word="情報"] [data-edit-source-title]',
    );
    if (!sentence || !title) throw new Error("missing edit controls");
    sentence.value = "編集した文。";
    title.value = "Edited";
    click(
      second.root.querySelector('.fc-saved-item[data-word="情報"] [data-action="save-context"]'),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await second.store.get()).saved[0]).toMatchObject({
      sentence: "編集した文。",
      sourceTitle: "Edited",
    });

    const renameInput = second.root.querySelector<HTMLInputElement>(
      `input[data-list-name="${listId}"]`,
    );
    if (!renameInput) throw new Error("missing rename input");
    renameInput.value = "N2";
    click(
      second.root.querySelector(`.fc-list-row[data-list="${listId}"] [data-action="rename-list"]`),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await second.store.get()).lists.find((list) => list.id === listId)?.name).toBe("N2");

    click(
      second.root.querySelector(`.fc-list-row[data-list="${listId}"] [data-action="delete-list"]`),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await second.store.get()).lists.some((list) => list.id === listId)).toBe(false);

    const copy = setup("manager", { [VOCABULARY_KEY]: await second.store.get() });
    await new Promise((resolve) => setTimeout(resolve, 0));
    click(copy.root.querySelector('.fc-saved-item[data-word="情報"] [data-action="delete-saved"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    const afterDelete = await copy.store.get();
    expect(afterDelete.saved).toEqual([]);
    expect(afterDelete.history).toHaveLength(2);
    expect(root).toBeDefined();
  });
});
