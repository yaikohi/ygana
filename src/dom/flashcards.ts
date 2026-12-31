import {
  dayLists,
  customLists,
  exportTsv,
  historyByDay,
  vocabularyKey,
  type DuplicateDecision,
  type HistoryEntry,
  type SavedWord,
  type SaveWordInput,
  type VocabularyState,
} from "../core/vocabulary";
import type { VocabularyStore } from "./vocabulary-store";

type FlashcardsSurface = "quick" | "manager";

export interface FlashcardsRuntime {
  store: VocabularyStore;
  surface: FlashcardsSurface;
  openManager(): void;
  download(filename: string, text: string): void;
  subscribe?(listener: () => void): () => void;
  now?(): number;
}

interface DuplicateState {
  existing: SavedWord;
  input: SaveWordInput;
  listIds: string[];
}

type Child = Node | string | null | undefined | false;

function el(
  doc: Document,
  tag: string,
  attributes: Record<string, string> = {},
  ...children: Child[]
): HTMLElement {
  const element = doc.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    element.append(typeof child === "string" ? doc.createTextNode(child) : child);
  }
  return element;
}

function button(
  doc: Document,
  label: string,
  attributes: Record<string, string> = {},
): HTMLButtonElement {
  const control = el(doc, "button", { type: "button", ...attributes }, label);
  return control as HTMLButtonElement;
}

function sourceText(title: string, url: string): string {
  if (title && url) return `${title} — ${url}`;
  return title || url;
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function mountFlashcards(
  root: HTMLElement,
  runtime: FlashcardsRuntime,
): { reload(): Promise<void> } {
  const doc = root.ownerDocument;
  const { store, surface } = runtime;
  let state: VocabularyState | null = null;
  let statusMessage = "";
  let statusState: "idle" | "success" | "error" = "idle";
  let selectedListIds = new Set<string>();
  let duplicate: DuplicateState | null = null;
  let duplicateFocusPending = false;
  let duplicateKeyListenerAttached = false;
  let clearConfirm = false;
  let clearFocusPending = false;
  let clearKeyListenerAttached = false;
  let exportScope = "all";
  let idCounter = 0;

  const now = (): number => (runtime.now ? runtime.now() : Date.now());
  const nextListId = (): string => {
    idCounter += 1;
    return `custom:${now().toString(36)}-${idCounter.toString(36)}`;
  };

  const setStatus = (message: string, kind: "idle" | "success" | "error" = "success"): void => {
    statusMessage = message;
    statusState = kind;
  };

  const savedKeys = (): Set<string> =>
    new Set((state?.saved ?? []).map((entry) => vocabularyKey(entry.word, entry.reading)));

  const activeListIds = (): string[] => {
    if (!state) return [];
    const existing = new Set(customLists(state).map((list) => list.id));
    return [...selectedListIds].filter((id) => existing.has(id));
  };

  const run = async (
    task: () => Promise<VocabularyState>,
    successMessage?: string,
  ): Promise<void> => {
    try {
      const next = await task();
      state = next;
      if (successMessage) setStatus(successMessage);
      render();
    } catch (err: unknown) {
      console.warn("[ygana]", err);
      setStatus("Could not save vocabulary data. Please try again.", "error");
      render();
    }
  };

  const onDuplicateKeyDown = (event: KeyboardEvent): void => {
    if (!duplicate || event.key !== "Escape") return;
    event.preventDefault();
    void resolveDuplicate("cancel");
  };

  const attachDuplicateKeyListener = (): void => {
    if (duplicateKeyListenerAttached) return;
    doc.addEventListener("keydown", onDuplicateKeyDown);
    duplicateKeyListenerAttached = true;
  };

  const detachDuplicateKeyListener = (): void => {
    if (!duplicateKeyListenerAttached) return;
    doc.removeEventListener("keydown", onDuplicateKeyDown);
    duplicateKeyListenerAttached = false;
  };

  const closeClearConfirm = (): void => {
    if (!clearConfirm) return;
    clearConfirm = false;
    clearFocusPending = false;
    detachClearKeyListener();
    render();
    root.querySelector<HTMLElement>("#fc-clear-history")?.focus();
  };

  const onClearKeyDown = (event: KeyboardEvent): void => {
    if (!clearConfirm || event.key !== "Escape") return;
    event.preventDefault();
    closeClearConfirm();
  };

  const attachClearKeyListener = (): void => {
    if (clearKeyListenerAttached) return;
    doc.addEventListener("keydown", onClearKeyDown);
    clearKeyListenerAttached = true;
  };

  const detachClearKeyListener = (): void => {
    if (!clearKeyListenerAttached) return;
    doc.removeEventListener("keydown", onClearKeyDown);
    clearKeyListenerAttached = false;
  };

  const openClearConfirm = (): void => {
    clearConfirm = true;
    clearFocusPending = true;
    attachClearKeyListener();
    render();
  };

  const confirmClearHistory = (): void => {
    clearConfirm = false;
    clearFocusPending = false;
    detachClearKeyListener();
    render();
    void run(() => store.clearHistory(), "History cleared. Saved words and lists were kept.").then(
      () => {
        root.querySelector<HTMLElement>("#fc-clear-history")?.focus();
      },
    );
  };

  const handleSaveHistory = async (entry: HistoryEntry): Promise<void> => {
    const input = {
      word: entry.word,
      reading: entry.reading,
      meanings: entry.meanings,
      sentence: entry.sentence,
      sourceTitle: entry.sourceTitle,
      sourceUrl: entry.sourceUrl,
      hoveredAt: entry.hoveredAt,
      savedAt: now(),
    };
    const listIds = activeListIds();
    try {
      const outcome = await store.saveWord(input, { listIds });
      state = outcome.state;
      if (outcome.status === "duplicate" && outcome.existing) {
        duplicate = {
          existing: outcome.existing,
          input,
          listIds,
        };
        duplicateFocusPending = true;
        attachDuplicateKeyListener();
        setStatus("This word is already saved. Choose how to resolve it.", "idle");
      } else if (outcome.status === "created" || outcome.status === "saved") {
        setStatus("Saved to Vocabulary.");
      }
      render();
    } catch (err: unknown) {
      console.warn("[ygana]", err);
      setStatus("Could not save the word. Please try again.", "error");
      render();
    }
  };

  const resolveDuplicate = async (decision: DuplicateDecision): Promise<void> => {
    if (!duplicate) return;
    const current = duplicate;
    const input: SaveWordInput = {
      ...current.input,
      meanings: [...current.input.meanings],
      savedAt: now(),
    };
    try {
      const outcome = await store.saveWord(input, {
        decision,
        listIds: current.listIds,
      });
      state = outcome.state;
      duplicate = null;
      detachDuplicateKeyListener();
      if (decision === "cancel") setStatus("Duplicate save cancelled.", "idle");
      else if (decision === "keep") setStatus("Kept the existing context.");
      else setStatus("Replaced the saved context.");
      render();
    } catch (err: unknown) {
      console.warn("[ygana]", err);
      setStatus("Could not resolve the duplicate. Please try again.", "error");
      render();
    }
  };

  const renderDuplicate = (): HTMLElement | null => {
    if (!duplicate) return null;
    const contextCard = (label: string, sentence: string, source: string): HTMLElement =>
      el(
        doc,
        "div",
        { class: "fc-context-card" },
        el(doc, "span", { class: "fc-context-label" }, label),
        el(doc, "p", { class: "fc-context-sentence" }, sentence || "(no sentence)"),
        el(doc, "p", { class: "fc-context-source" }, source || "(no source)"),
      );
    const actions = el(doc, "div", { class: "fc-dialog-actions" });
    const keep = button(doc, "Keep existing", { "data-decision": "keep" });
    const replace = button(doc, "Replace", { "data-decision": "replace" });
    const cancel = button(doc, "Cancel", { "data-decision": "cancel" });
    keep.addEventListener("click", () => void resolveDuplicate("keep"));
    replace.addEventListener("click", () => void resolveDuplicate("replace"));
    cancel.addEventListener("click", () => void resolveDuplicate("cancel"));
    actions.append(keep, replace, cancel);
    const dialog = el(
      doc,
      "div",
      {
        class: "fc-dialog",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "Word already saved",
        tabindex: "-1",
      },
      el(doc, "h2", {}, "Word already saved"),
      el(
        doc,
        "div",
        { class: "fc-dialog-contexts" },
        contextCard(
          "Existing",
          duplicate.existing.sentence,
          sourceText(duplicate.existing.sourceTitle, duplicate.existing.sourceUrl),
        ),
        contextCard(
          "Incoming",
          duplicate.input.sentence,
          sourceText(duplicate.input.sourceTitle, duplicate.input.sourceUrl),
        ),
      ),
      actions,
    );
    return el(doc, "div", { class: "fc-dialog-backdrop" }, dialog);
  };

  const renderClearDialog = (): HTMLElement | null => {
    if (!clearConfirm) return null;
    const actions = el(doc, "div", { class: "fc-dialog-actions" });
    const cancel = button(doc, "Cancel", { "data-clear-decision": "cancel" });
    const confirm = button(doc, "Clear history", {
      "data-clear-decision": "confirm",
      class: "fc-danger-button",
    });
    cancel.addEventListener("click", closeClearConfirm);
    confirm.addEventListener("click", confirmClearHistory);
    actions.append(cancel, confirm);
    const dialog = el(
      doc,
      "div",
      {
        class: "fc-dialog",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "Clear history",
        tabindex: "-1",
      },
      el(doc, "h2", {}, "Clear history?"),
      el(
        doc,
        "p",
        { class: "fc-dialog-copy" },
        "Clearing removes history only. Saved words and lists are kept.",
      ),
      actions,
    );
    return el(doc, "div", { class: "fc-dialog-backdrop" }, dialog);
  };

  const renderHistoryItem = (entry: HistoryEntry, saved: Set<string>): HTMLElement => {
    const key = vocabularyKey(entry.word, entry.reading);
    const isSaved = saved.has(key);
    const head = el(
      doc,
      "div",
      { class: "fc-word-head" },
      el(doc, "span", { class: "fc-word" }, entry.word),
      entry.reading ? el(doc, "span", { class: "fc-reading" }, entry.reading) : null,
      isSaved ? el(doc, "span", { class: "fc-saved-badge" }, "Saved") : null,
    );
    const meanings = el(doc, "p", { class: "fc-meanings" }, entry.meanings.join("; "));
    const meta = el(
      doc,
      "p",
      { class: "fc-meta" },
      `${surface === "manager" ? formatTime(entry.hoveredAt) : ""}${
        surface === "manager" && entry.sourceTitle ? " · " : ""
      }${entry.sourceTitle || ""}`,
    );
    const sentence = entry.sentence
      ? el(doc, "p", { class: "fc-context-sentence" }, entry.sentence)
      : null;
    const save = button(doc, isSaved ? "Update saved word" : "Save", {
      "data-action": "save-history",
    });
    save.addEventListener("click", () => void handleSaveHistory(entry));
    const actions = el(doc, "div", { class: "fc-item-actions" }, save);
    return el(
      doc,
      "article",
      {
        class: "fc-card fc-history-item",
        "data-word": entry.word,
        "data-reading": entry.reading,
      },
      head,
      meanings,
      meta,
      sentence,
      actions,
    );
  };

  const renderHistoryControls = (includeClear: boolean): HTMLElement => {
    const paused = state?.historyPaused ?? false;
    const pause = button(doc, paused ? "Resume history" : "Pause history", {
      id: "fc-pause-history",
      "aria-pressed": paused ? "true" : "false",
    });
    pause.addEventListener("click", () => {
      const nextPaused = !(state?.historyPaused ?? false);
      void run(
        () => store.setHistoryPaused(nextPaused),
        nextPaused
          ? "History paused. Existing entries and saves remain available."
          : "History resumed.",
      );
    });
    const clear = includeClear
      ? button(doc, "Clear history", {
          id: "fc-clear-history",
          class: "fc-danger-button",
        })
      : null;
    clear?.addEventListener("click", openClearConfirm);
    const hint = el(
      doc,
      "p",
      { class: "fc-hint" },
      paused
        ? "History is paused. New lookups are not recorded; manual saves still work."
        : includeClear
          ? "History records looked-up words locally until you clear it."
          : "History records looked-up words locally until you clear it in the vocabulary manager.",
    );
    return el(
      doc,
      "section",
      { class: "fc-section fc-controls", "aria-label": "History controls" },
      el(doc, "div", { class: "fc-control-row" }, pause, clear),
      hint,
    );
  };

  const renderListCheckboxes = (): HTMLElement | null => {
    if (!state) return null;
    const lists = customLists(state);
    if (lists.length === 0) return null;
    const group = el(doc, "div", { class: "fc-save-lists" });
    group.append(el(doc, "span", { class: "fc-field-label" }, "Also add new saves to"));
    const row = el(doc, "div", { class: "fc-check-grid" });
    for (const list of lists) {
      const input = doc.createElement("input");
      input.type = "checkbox";
      input.checked = selectedListIds.has(list.id);
      input.value = list.id;
      input.dataset.saveList = list.id;
      input.addEventListener("change", () => {
        if (input.checked) selectedListIds.add(list.id);
        else selectedListIds.delete(list.id);
      });
      const label = el(doc, "label", { class: "fc-check" }, input, el(doc, "span", {}, list.name));
      row.append(label);
    }
    group.append(row);
    return group;
  };

  const renderExport = (): HTMLElement => {
    const lists = state?.lists ?? [];
    const select = doc.createElement("select");
    select.id = "fc-export-scope";
    select.setAttribute("aria-label", "Export scope");
    const allOption = doc.createElement("option");
    allOption.value = "all";
    allOption.textContent = `All saved words (${state?.saved.length ?? 0})`;
    select.append(allOption);
    for (const list of lists) {
      const option = doc.createElement("option");
      option.value = list.id;
      option.textContent = `${list.name} (${list.keys.length})`;
      select.append(option);
    }
    if (!lists.some((list) => list.id === exportScope)) exportScope = "all";
    select.value = exportScope;
    select.addEventListener("change", () => {
      exportScope = select.value;
    });
    const output = doc.createElement("textarea");
    output.id = "fc-export-output";
    output.readOnly = true;
    output.rows = 3;
    output.setAttribute("aria-label", "Anki TSV export preview");
    output.placeholder = "Export output appears here.";
    const exportButton = button(doc, "Export TSV", { id: "fc-export-button" });
    exportButton.addEventListener("click", () => {
      if (!state) return;
      const text = exportTsv(state, exportScope);
      output.value = text;
      if (!text) {
        setStatus("No saved words to export.", "error");
      } else {
        const rows = text.split("\n").length;
        runtime.download("ygana-flashcards.tsv", text);
        setStatus(`Exported ${rows} ${rows === 1 ? "word" : "words"}.`);
      }
      const statusEl = root.querySelector<HTMLElement>(".fc-status");
      if (statusEl) {
        statusEl.textContent = statusMessage;
        statusEl.dataset.state = statusState;
      }
    });
    return el(
      doc,
      "section",
      { class: "fc-section", "aria-label": "Export" },
      el(doc, "h2", {}, "Anki export"),
      el(
        doc,
        "p",
        { class: "fc-hint" },
        "UTF-8 TSV with no header: Word, Reading, Meaning, Sentence, Source, Tags.",
      ),
      el(doc, "div", { class: "fc-export-row" }, select, exportButton),
      output,
    );
  };

  const renderQuick = (): void => {
    if (!state) return;
    const saved = savedKeys();
    const top = el(
      doc,
      "div",
      { class: "fc-quick-head" },
      el(doc, "h2", {}, "Vocabulary"),
      button(doc, "Open vocabulary manager", { id: "open-flashcards-manager" }),
    );
    top
      .querySelector<HTMLButtonElement>("#open-flashcards-manager")
      ?.addEventListener("click", () => {
        runtime.openManager();
      });
    const historySection = el(doc, "section", { class: "fc-section" });
    historySection.append(el(doc, "h2", {}, "Recent history"));
    const recent = state.history.slice(0, 5);
    if (recent.length === 0) {
      historySection.append(el(doc, "p", { class: "fc-empty" }, "No lookups yet."));
    } else {
      for (const entry of recent) historySection.append(renderHistoryItem(entry, saved));
    }
    const selected = renderListCheckboxes();
    const status = el(
      doc,
      "p",
      { class: "fc-status", role: "status", "aria-live": "polite" },
      statusMessage,
    );
    status.dataset.state = statusState;
    const children: Child[] = [
      top,
      status,
      selected,
      historySection,
      renderHistoryControls(false),
      renderDuplicate(),
    ];
    root.replaceChildren(
      ...children.filter((child): child is HTMLElement => child instanceof HTMLElement),
    );
  };

  const renderListManagement = (): HTMLElement => {
    const section = el(doc, "section", { class: "fc-section fc-lists" });
    section.append(
      el(doc, "h2", {}, "Lists"),
      el(
        doc,
        "p",
        { class: "fc-hint" },
        "Day lists appear automatically for saved words and disappear when emptied. Custom lists stay even when empty.",
      ),
    );
    const input = doc.createElement("input");
    input.id = "fc-new-list-name";
    input.type = "text";
    input.placeholder = "New list name";
    input.setAttribute("aria-label", "New list name");
    const createButton = button(doc, "Create list", { id: "fc-create-list" });
    const create = (): void => {
      const name = input.value.trim();
      if (!name) {
        setStatus("Enter a list name first.", "error");
        render();
        return;
      }
      void run(() => store.createCustomList(name, nextListId()), `Created list “${name}”.`);
    };
    createButton.addEventListener("click", create);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        create();
      }
    });
    section.append(el(doc, "div", { class: "fc-create-row" }, input, createButton));

    for (const list of dayLists(state ?? { ...emptyState() })) {
      section.append(
        el(
          doc,
          "div",
          { class: "fc-list-row fc-list-row-day", "data-list": list.id },
          el(doc, "span", { class: "fc-list-name" }, list.name),
          el(doc, "span", { class: "fc-list-count" }, `${list.keys.length} saved`),
        ),
      );
    }
    for (const list of customLists(state ?? emptyState())) {
      const nameInput = doc.createElement("input");
      nameInput.type = "text";
      nameInput.value = list.name;
      nameInput.dataset.listName = list.id;
      nameInput.setAttribute("aria-label", `Rename ${list.name}`);
      const rename = button(doc, "Rename", { "data-action": "rename-list" });
      rename.addEventListener("click", () => {
        void run(() => store.renameCustomList(list.id, nameInput.value), "List renamed.");
      });
      const remove = button(doc, "Delete", {
        "data-action": "delete-list",
        class: "fc-danger-button",
      });
      remove.addEventListener("click", () => {
        void run(() => store.deleteCustomList(list.id), `Deleted list “${list.name}”.`);
      });
      section.append(
        el(
          doc,
          "div",
          { class: "fc-list-row", "data-list": list.id },
          nameInput,
          el(doc, "span", { class: "fc-list-count" }, `${list.keys.length} saved`),
          rename,
          remove,
        ),
      );
    }
    return section;
  };

  const renderSavedWord = (entry: SavedWord): HTMLElement => {
    const key = vocabularyKey(entry.word, entry.reading);
    const lists = state?.lists ?? [];
    const memberships = el(doc, "div", { class: "fc-memberships" });
    memberships.append(el(doc, "span", { class: "fc-field-label" }, "Lists"));
    const grid = el(doc, "div", { class: "fc-check-grid" });
    for (const list of lists) {
      const input = doc.createElement("input");
      input.type = "checkbox";
      input.checked = list.keys.includes(key);
      input.dataset.membership = list.id;
      input.addEventListener("change", () => {
        if (input.checked) {
          void run(
            () => store.addWordToList(list.id, entry.word, entry.reading),
            "List membership updated.",
          );
        } else {
          void run(
            () => store.removeWordFromList(list.id, entry.word, entry.reading),
            "List membership updated.",
          );
        }
      });
      grid.append(el(doc, "label", { class: "fc-check" }, input, el(doc, "span", {}, list.name)));
    }
    if (lists.length === 0) {
      grid.append(el(doc, "span", { class: "fc-hint" }, "No lists yet."));
    }
    memberships.append(grid);

    const sentence = doc.createElement("textarea");
    sentence.rows = 2;
    sentence.value = entry.sentence;
    sentence.dataset.editSentence = "true";
    sentence.setAttribute("aria-label", `Sentence for ${entry.word}`);
    const titleInput = doc.createElement("input");
    titleInput.type = "text";
    titleInput.value = entry.sourceTitle;
    titleInput.dataset.editSourceTitle = "true";
    titleInput.setAttribute("aria-label", `Source title for ${entry.word}`);
    const urlInput = doc.createElement("input");
    urlInput.type = "text";
    urlInput.value = entry.sourceUrl;
    urlInput.dataset.editSourceUrl = "true";
    urlInput.setAttribute("aria-label", `Source URL for ${entry.word}`);
    const saveContext = button(doc, "Save context", { "data-action": "save-context" });
    saveContext.addEventListener("click", () => {
      void run(
        () =>
          store.updateSavedWord(entry.word, entry.reading, {
            sentence: sentence.value,
            sourceTitle: titleInput.value,
            sourceUrl: urlInput.value,
          }),
        "Context updated.",
      );
    });
    const remove = button(doc, "Remove saved word", {
      "data-action": "delete-saved",
      class: "fc-danger-button",
    });
    remove.addEventListener("click", () => {
      void run(
        () => store.deleteSavedWord(entry.word, entry.reading),
        "Removed from saved words and lists. History was kept.",
      );
    });
    return el(
      doc,
      "article",
      { class: "fc-card fc-saved-item", "data-word": entry.word, "data-reading": entry.reading },
      el(
        doc,
        "div",
        { class: "fc-word-head" },
        el(doc, "span", { class: "fc-word" }, entry.word),
        entry.reading ? el(doc, "span", { class: "fc-reading" }, entry.reading) : null,
        el(doc, "span", { class: "fc-chip fc-chip-day" }, entry.encounterDate),
      ),
      el(doc, "p", { class: "fc-meanings" }, entry.meanings.join("; ")),
      memberships,
      el(
        doc,
        "div",
        { class: "fc-edit-grid" },
        el(doc, "label", {}, el(doc, "span", { class: "fc-field-label" }, "Sentence"), sentence),
        el(
          doc,
          "label",
          {},
          el(doc, "span", { class: "fc-field-label" }, "Source title"),
          titleInput,
        ),
        el(doc, "label", {}, el(doc, "span", { class: "fc-field-label" }, "Source URL"), urlInput),
      ),
      el(doc, "div", { class: "fc-item-actions" }, saveContext, remove),
    );
  };

  const renderManager = (): void => {
    if (!state) return;
    const saved = savedKeys();
    const header = el(
      doc,
      "header",
      { class: "fc-manager-header" },
      el(doc, "h1", {}, "Ygana Vocabulary"),
      el(
        doc,
        "p",
        { class: "fc-hint" },
        "Vocabulary history, saved lists, and Anki export stay in this browser's local storage.",
      ),
    );
    const status = el(
      doc,
      "p",
      { class: "fc-status", role: "status", "aria-live": "polite" },
      statusMessage,
    );
    status.dataset.state = statusState;

    const savedSection = el(doc, "section", { class: "fc-section fc-saved" });
    savedSection.append(el(doc, "h2", {}, "Saved words"));
    if (state.saved.length === 0) {
      savedSection.append(el(doc, "p", { class: "fc-empty" }, "No saved words yet."));
    } else {
      for (const entry of state.saved) savedSection.append(renderSavedWord(entry));
    }

    const historySection = el(doc, "section", { class: "fc-section fc-history" });
    historySection.append(el(doc, "h2", {}, "History"));
    if (state.history.length === 0) {
      historySection.append(el(doc, "p", { class: "fc-empty" }, "No lookups yet."));
    } else {
      for (const group of historyByDay(state.history)) {
        const groupEl = el(doc, "div", { class: "fc-history-day", "data-day": group.date });
        groupEl.append(el(doc, "h3", {}, group.date));
        for (const entry of group.entries) groupEl.append(renderHistoryItem(entry, saved));
        historySection.append(groupEl);
      }
    }

    const children = [
      header,
      status,
      renderHistoryControls(true),
      renderExport(),
      renderListManagement(),
      selectedListElement(),
      savedSection,
      historySection,
      renderDuplicate(),
      renderClearDialog(),
    ];
    root.replaceChildren(
      ...children.filter((child): child is HTMLElement => child instanceof HTMLElement),
    );
  };

  const selectedListElement = (): HTMLElement | null => {
    const selected = renderListCheckboxes();
    if (!selected) return null;
    return el(doc, "section", { class: "fc-section" }, el(doc, "h2", {}, "Save targets"), selected);
  };

  const render = (): void => {
    const active = doc.activeElement;
    const activeId =
      active instanceof HTMLElement && active.id && root.contains(active) ? active.id : "";
    if (!state) {
      root.replaceChildren(el(doc, "p", { class: "fc-empty" }, "Loading…"));
      return;
    }
    if (surface === "manager") renderManager();
    else renderQuick();
    if (duplicate && (duplicateFocusPending || !root.contains(doc.activeElement))) {
      duplicateFocusPending = false;
      const target =
        root.querySelector<HTMLElement>('.fc-dialog [data-decision="keep"]') ??
        root.querySelector<HTMLElement>(".fc-dialog");
      target?.focus();
    } else if (clearConfirm && (clearFocusPending || !root.contains(doc.activeElement))) {
      clearFocusPending = false;
      const target =
        root.querySelector<HTMLElement>('[data-clear-decision="cancel"]') ??
        root.querySelector<HTMLElement>(".fc-dialog");
      target?.focus();
    } else if (activeId) {
      root.querySelector<HTMLElement>(`#${activeId}`)?.focus();
    }
  };

  const load = async (): Promise<void> => {
    render();
    try {
      state = await store.get();
      const existingCustom = new Set(customLists(state).map((list) => list.id));
      selectedListIds = new Set([...selectedListIds].filter((id) => existingCustom.has(id)));
    } catch (err: unknown) {
      console.warn("[ygana]", err);
      setStatus("Could not load vocabulary data.", "error");
      state = null;
    }
    render();
  };

  if (runtime.subscribe) {
    runtime.subscribe(() => {
      void store.get().then(
        (loaded) => {
          state = loaded;
          render();
        },
        (err: unknown) => console.warn("[ygana]", err),
      );
    });
  }

  void load();
  return {
    reload() {
      return load();
    },
  };
}

function emptyState(): VocabularyState {
  return {
    version: 1,
    historyPaused: false,
    history: [],
    saved: [],
    lists: [],
  };
}
