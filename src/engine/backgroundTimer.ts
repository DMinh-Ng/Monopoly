/**
 * Background-safe timer powered by an inline Dedicated Web Worker.
 *
 * Browsers aggressively throttle `window.setTimeout` / `setInterval` in hidden tabs
 * (clamped to >=1000ms immediately and up to 60s after 5 minutes).
 * Dedicated Web Workers are exempt from main-thread visibility throttling, so Host bot
 * turns and offline bot steps continue advancing in real time while the tab is hidden.
 *
 * Falls back cleanly to `globalThis.setTimeout` in non-browser / test / strict-CSP envs.
 */

const WORKER_SOURCE = `
const timers = new Map();
self.onmessage = function (ev) {
  const data = ev.data;
  if (!data) return;
  if (data.type === 'set') {
    const id = data.id;
    const handle = setTimeout(function () {
      timers.delete(id);
      self.postMessage({ id: id });
    }, Math.max(0, data.delay || 0));
    timers.set(id, handle);
  } else if (data.type === 'clear') {
    const handle = timers.get(data.id);
    if (handle !== undefined) {
      clearTimeout(handle);
      timers.delete(data.id);
    }
  }
};
`;

interface PendingEntry {
  callback: () => void;
  fallbackHandle?: ReturnType<typeof setTimeout>;
  intervalMs?: number;
}

class BackgroundTimerManager {
  private worker: Worker | null = null;
  private workerInitAttempted = false;
  private nextId = 1;
  private entries = new Map<number, PendingEntry>();

  private ensureWorker(): Worker | null {
    if (this.worker) return this.worker;
    if (this.workerInitAttempted) return null;
    this.workerInitAttempted = true;

    if (
      typeof window === 'undefined' ||
      typeof Worker === 'undefined' ||
      typeof Blob === 'undefined' ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      return null;
    }

    try {
      const blob = new Blob([WORKER_SOURCE], {
        type: 'application/javascript',
      });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      URL.revokeObjectURL(url);

      worker.onmessage = (ev: MessageEvent<{ id?: number }>) => {
        const id = ev.data?.id;
        if (typeof id !== 'number') return;
        this.fire(id);
      };

      worker.onerror = () => {
        // Fallback any active timers to main-thread setTimeout if worker dies
        this.worker = null;
        for (const [id, entry] of this.entries.entries()) {
          if (entry.fallbackHandle === undefined) {
            entry.fallbackHandle = setTimeout(
              () => this.fire(id),
              entry.intervalMs ?? 50,
            );
          }
        }
      };

      this.worker = worker;
      return worker;
    } catch {
      return null;
    }
  }

  private fire(id: number): void {
    const entry = this.entries.get(id);
    if (!entry) return;

    if (entry.intervalMs !== undefined) {
      this.scheduleRaw(id, entry, entry.intervalMs);
    } else {
      this.entries.delete(id);
    }

    try {
      entry.callback();
    } catch (err) {
      // Surface callback errors asynchronously without breaking worker dispatch
      setTimeout(() => {
        throw err;
      }, 0);
    }
  }

  private scheduleRaw(id: number, entry: PendingEntry, delayMs: number): void {
    const safeDelay = Math.max(0, Math.round(delayMs));
    const worker = this.ensureWorker();
    if (worker) {
      entry.fallbackHandle = undefined;
      worker.postMessage({ type: 'set', id, delay: safeDelay });
    } else {
      entry.fallbackHandle = setTimeout(() => this.fire(id), safeDelay);
    }
  }

  public setTimeout(callback: () => void, delayMs: number): number {
    const id = this.nextId++;
    const entry: PendingEntry = { callback };
    this.entries.set(id, entry);
    this.scheduleRaw(id, entry, delayMs);
    return id;
  }

  public clearTimeout(id: number | null | undefined): void {
    if (id === null || id === undefined) return;
    const entry = this.entries.get(id);
    if (!entry) return;
    this.entries.delete(id);
    if (entry.fallbackHandle !== undefined) {
      clearTimeout(entry.fallbackHandle);
    }
    if (this.worker) {
      this.worker.postMessage({ type: 'clear', id });
    }
  }

  public setInterval(callback: () => void, intervalMs: number): number {
    const id = this.nextId++;
    const safeInterval = Math.max(16, Math.round(intervalMs));
    const entry: PendingEntry = { callback, intervalMs: safeInterval };
    this.entries.set(id, entry);
    this.scheduleRaw(id, entry, safeInterval);
    return id;
  }

  public clearInterval(id: number | null | undefined): void {
    this.clearTimeout(id);
  }
}

const bgTimer = new BackgroundTimerManager();

export function setBgTimeout(callback: () => void, delayMs: number): number {
  return bgTimer.setTimeout(callback, delayMs);
}

export function clearBgTimeout(id: number | null | undefined): void {
  bgTimer.clearTimeout(id);
}

export function setBgInterval(callback: () => void, intervalMs: number): number {
  return bgTimer.setInterval(callback, intervalMs);
}

export function clearBgInterval(id: number | null | undefined): void {
  bgTimer.clearInterval(id);
}
