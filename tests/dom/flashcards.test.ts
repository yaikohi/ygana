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

function setup(
  surface: "quick" | "manager",
  initial?: Record<string, unknown>,
  subscribe?: FlashcardsRuntime["subscribe"],
) {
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
    ...(subscribe ? { subscribe } : {}),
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
    expect(saveButton?.textContent).toBe("Save");
    click(saveButton);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(second.root.textContent).toContain("Saved to Vocabulary.");
    expect(
      second.root.querySelector<HTMLButtonElement>(
        '.fc-history-item[data-word="情報"] [data-action="save-history"]',
      )?.textContent,
    ).toBe("Update saved word");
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

  it("pauses and resumes history from the quick surface without manager-only actions", async () => {
    const { store } = setup("quick");
    await store.recordLookup(lookup, day);
    await store.saveWord({ ...lookup, hoveredAt: day });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const data = { [VOCABULARY_KEY]: await store.get() };
    document.body.innerHTML = "";
    const second = setup("quick", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(second.root.querySelector("#fc-clear-history")).toBeNull();
    expect(second.root.querySelector("#fc-export-button")).toBeNull();
    expect(second.root.textContent).not.toContain("Clear history");
    expect(second.root.textContent).not.toContain("Anki export");
    const pause = second.root.querySelector<HTMLButtonElement>("#fc-pause-history");
    expect(pause?.textContent).toBe("Pause history");
    expect(second.root.textContent).toContain("clear it in the vocabulary manager");
    click(pause);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(second.root.querySelector<HTMLButtonElement>("#fc-pause-history")?.textContent).toBe(
      "Resume history",
    );
    expect(second.root.textContent).toContain("History is paused");

    click(second.root.querySelector("#fc-pause-history"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(second.root.querySelector<HTMLButtonElement>("#fc-pause-history")?.textContent).toBe(
      "Pause history",
    );
    const state = await second.store.get();
    expect(state.history).toHaveLength(1);
    expect(state.saved).toHaveLength(1);
  });

  it("confirms clearing history in the manager with cancel, Escape, and keep saved words and lists", async () => {
    const { store } = setup("manager");
    await store.createCustomList("JLPT", "custom:jlpt");
    await store.recordLookup(lookup, day);
    await store.saveWord({ ...lookup, hoveredAt: day, savedAt: day });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const data = { [VOCABULARY_KEY]: await store.get() };
    document.body.innerHTML = "";
    let notifyStorage: (() => void) | undefined;
    const second = setup("manager", data, (listener) => {
      notifyStorage = listener;
      return () => undefined;
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const clearSpy = vi.spyOn(second.store, "clearHistory");
    const trigger = second.root.querySelector<HTMLButtonElement>("#fc-clear-history");
    expect(trigger?.classList.contains("fc-danger-button")).toBe(true);
    click(trigger);
    await new Promise((resolve) => setTimeout(resolve, 0));

    let dialog = second.root.querySelector<HTMLElement>('.fc-dialog[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(dialog?.querySelector("h2")?.textContent).toBe("Clear history?");
    expect(dialog?.textContent).toContain(
      "Clearing removes history only. Saved words and lists are kept.",
    );
    expect(document.activeElement?.getAttribute("data-clear-decision")).toBe("cancel");

    click(dialog?.querySelector('[data-clear-decision="cancel"]') ?? null);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(clearSpy).not.toHaveBeenCalled();
    expect(second.root.querySelector(".fc-dialog")).toBeNull();
    expect((await second.store.get()).history).toHaveLength(1);
    expect((await second.store.get()).saved).toHaveLength(1);
    expect((await second.store.get()).lists.some((list) => list.id === "custom:jlpt")).toBe(true);
    expect(document.activeElement?.id).toBe("fc-clear-history");

    click(second.root.querySelector("#fc-clear-history"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.activeElement?.getAttribute("data-clear-decision")).toBe("cancel");
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(clearSpy).not.toHaveBeenCalled();
    expect(second.root.querySelector(".fc-dialog")).toBeNull();
    expect((await second.store.get()).history).toHaveLength(1);
    expect(document.activeElement?.id).toBe("fc-clear-history");

    click(second.root.querySelector("#fc-clear-history"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    click(second.root.querySelector('[data-clear-decision="confirm"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(second.root.querySelector(".fc-dialog")).toBeNull();
    expect(second.root.textContent).toContain("History cleared. Saved words and lists were kept.");
    const cleared = await second.store.get();
    expect(cleared.history).toEqual([]);
    expect(cleared.saved).toHaveLength(1);
    expect(cleared.lists.some((list) => list.id === "custom:jlpt")).toBe(true);
    expect(cleared.lists.some((list) => list.kind === "day")).toBe(true);
    expect(document.activeElement?.id).toBe("fc-clear-history");
    notifyStorage?.();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.activeElement?.id).toBe("fc-clear-history");
  });

  it("keeps history and shows error feedback when clearing fails in the manager", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { store } = setup("manager");
    await store.recordLookup(lookup, day);
    await store.saveWord({ ...lookup, hoveredAt: day, savedAt: day });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const data = { [VOCABULARY_KEY]: await store.get() };
    document.body.innerHTML = "";
    const second = setup("manager", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const clearSpy = vi
      .spyOn(second.store, "clearHistory")
      .mockRejectedValueOnce(new Error("disk full"));
    click(second.root.querySelector("#fc-clear-history"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    click(second.root.querySelector('[data-clear-decision="confirm"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(second.root.querySelector(".fc-dialog")).toBeNull();
    expect(second.root.textContent).toContain("Could not save vocabulary data. Please try again.");
    const state = await second.store.get();
    expect(state.history).toHaveLength(1);
    expect(state.saved).toHaveLength(1);
    expect(state.lists.some((list) => list.kind === "day")).toBe(true);
  });

  it("orders the quick surface and caps recent history at five entries", async () => {
    const { store } = setup("quick");
    await store.createCustomList("JLPT", "custom:jlpt");
    for (let i = 0; i < 6; i++) {
      await store.recordLookup(
        { ...lookup, word: `語${i}`, reading: `ご${i}` },
        day - (i + 1) * 60_000,
      );
    }
    await store.recordLookup(lookup, day);
    await store.saveWord({ ...lookup, hoveredAt: day, savedAt: day });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const data = { [VOCABULARY_KEY]: await store.get() };
    document.body.innerHTML = "";
    const second = setup("quick", data);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const children = [...second.root.children];
    expect(children[0]?.classList.contains("fc-quick-head")).toBe(true);
    expect(second.root.querySelector(".fc-quick-head h2")?.textContent).toBe("Vocabulary");
    expect(second.root.querySelector("#open-flashcards-manager")?.textContent).toBe(
      "Open vocabulary manager",
    );
    expect(children[1]?.classList.contains("fc-status")).toBe(true);
    expect(children[2]?.classList.contains("fc-save-lists")).toBe(true);
    expect(children[2]?.textContent).toContain("Also add new saves to");
    expect(children[3]?.querySelector("h2")?.textContent).toBe("Recent history");
    expect(children[3]?.querySelectorAll(".fc-history-item")).toHaveLength(5);
    expect(children[4]?.querySelector("#fc-pause-history")?.textContent).toBe("Pause history");
    expect(children[4]?.querySelector("#fc-clear-history")).toBeNull();
    expect(children[4]?.textContent).toContain("History records looked-up words locally");
    expect(second.root.querySelector("#fc-export-button")).toBeNull();
    expect(second.root.querySelector(".fc-list-chips")).toBeNull();
    const firstHistory = second.root.querySelector<HTMLElement>(".fc-history-item");
    expect(firstHistory?.dataset.word).toBe("情報");
    expect(firstHistory?.querySelector(".fc-saved-badge")?.textContent).toBe("Saved");
    expect(firstHistory?.querySelector('[data-action="save-history"]')?.textContent).toBe(
      "Update saved word",
    );
    const unsaved = second.root.querySelector<HTMLElement>('.fc-history-item[data-word="語5"]');
    expect(unsaved?.querySelector('[data-action="save-history"]')?.textContent).toBe("Save");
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

    const saveAgain = second.root.querySelector<HTMLElement>(
      '.fc-history-item [data-action="save-history"]',
    );
    expect(saveAgain?.textContent).toBe("Update saved word");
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

  it("opens the vocabulary manager from the quick surface without manager-only sections", async () => {
    const { store } = setup("quick", {});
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

    expect(second.root.querySelector(".fc-quick-head h2")?.textContent).toBe("Vocabulary");
    const open = second.root.querySelector<HTMLButtonElement>("#open-flashcards-manager");
    expect(open?.textContent).toBe("Open vocabulary manager");
    click(open);
    expect(second.openManager).toHaveBeenCalledTimes(1);
    expect(second.root.querySelector(".fc-save-lists")).toBeNull();
    expect(second.root.textContent).not.toContain("Also add new saves to");
    expect(second.root.querySelector("#fc-export-button")).toBeNull();
    expect(second.root.querySelector("#fc-export-output")).toBeNull();
    expect(second.root.textContent).not.toContain("Anki export");
    expect(second.root.querySelector("#fc-clear-history")).toBeNull();
  });

  it("exports TSV to the preview and download from the manager and shows empty history", async () => {
    const { store, download } = setup("manager", {});
    await store.saveWord(
      {
        ...lookup,
        sentence: "情報を読む。",
        hoveredAt: day,
      },
      {},
    );
    const second = setup("manager", { [VOCABULARY_KEY]: await store.get() });
    await new Promise((resolve) => setTimeout(resolve, 0));

    const exportButton = second.root.querySelector<HTMLButtonElement>("#fc-export-button");
    click(exportButton);
    const output = second.root.querySelector<HTMLTextAreaElement>("#fc-export-output");
    expect(output?.value).toBe(
      "情報\tじょうほう\tinformation; news\t<b>情報</b>を読む。\tExample — https://example.com/article\t2026-02-05",
    );
    expect(second.download).toHaveBeenCalledWith("ygana-flashcards.tsv", output?.value);
    expect(second.root.textContent).toContain("Exported 1 word.");
    expect(second.root.textContent).toContain("No lookups yet.");
    expect(download).not.toHaveBeenCalled();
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
      "Ygana Vocabulary",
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
