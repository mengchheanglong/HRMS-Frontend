/**
 * Minimal in-memory store used by the mock repositories, built on Angular
 * signals. State lives in the browser and resets on reload. Templates and
 * computed() read `store.state()` and update automatically.
 */
import { signal, type Signal } from "@angular/core";

export interface Store<T> {
  /** Reactive read for templates and computed(). */
  state: Signal<T>;
  /** Non-reactive read for event handlers. */
  get: () => T;
  set: (next: T | ((current: T) => T)) => void;
  seed: T;
}

export function createStore<T>(seed: T): Store<T> {
  const s = signal(seed);
  return {
    seed,
    state: s.asReadonly(),
    get: () => s(),
    set: (next) => s.set(typeof next === "function" ? (next as (c: T) => T)(s()) : next),
  };
}

/** Updates one item in a list store by id. */
export function updateById<T extends { id: string }>(store: Store<T[]>, id: string, patch: Partial<T> | ((item: T) => T)) {
  store.set((list) => list.map((item) => (item.id === id ? (typeof patch === "function" ? patch(item) : { ...item, ...patch }) : item)));
}

export class MockApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
