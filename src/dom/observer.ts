export interface PageObserver {
  start(): void;
  stop(): void;
}

export function createPageObserver(
  processRoots: (roots: Node[]) => Promise<void>,
  onError: (err: unknown) => void = (err) => console.warn("[ygana]", err),
  debounceMs = 250,
): PageObserver {
  const pending = new Set<Node>();
  let observer: MutationObserver | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let flushing = false;

  function schedule(): void {
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), debounceMs);
  }

  async function flush(): Promise<void> {
    if (flushing) {
      schedule();
      return;
    }
    flushing = true;
    const roots = [...pending];
    pending.clear();
    try {
      if (roots.length > 0) await processRoots(roots);
    } catch (err) {
      onError(err);
    } finally {
      flushing = false;
      if (pending.size > 0) schedule();
    }
  }

  return {
    start() {
      if (observer) return;
      observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === "characterData") {
            pending.add(mutation.target);
          } else {
            for (const node of mutation.addedNodes) pending.add(node);
          }
        }
        schedule();
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    },
    stop() {
      observer?.disconnect();
      observer = null;
      clearTimeout(timer);
      pending.clear();
    },
  };
}
