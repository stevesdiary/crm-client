import '@testing-library/jest-dom';

// Newer Node versions define a global `localStorage` that throws unless a flag is passed,
// which shadows jsdom's. Provide a plain in-memory implementation for tests.
if (typeof globalThis.localStorage?.getItem !== 'function') {
  const store = new Map<string, string>();
  const shim: Storage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (k) => (store.has(k) ? store.get(k)! : null),
    key: (i) => [...store.keys()][i] ?? null,
    removeItem: (k) => void store.delete(k),
    setItem: (k, v) => void store.set(k, String(v)),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: shim, configurable: true });
  Object.defineProperty(window, 'localStorage', { value: shim, configurable: true });
}
