// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// ADDED (session refresh): newer Node versions define their own global `localStorage`, which is empty unless
// Node is started with --localstorage-file, and it hides jsdom's. Give tests a working in-memory Storage.
(() => {
  let works = false;
  try {
    globalThis.localStorage.setItem('__probe__', '1');
    globalThis.localStorage.removeItem('__probe__');
    works = true;
  } catch {
    works = false;
  }
  if (works) return;

  const store = new Map();
  const memoryStorage = {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => store.set(String(k), String(v)),
    removeItem: (k) => store.delete(String(k)),
    clear: () => store.clear(),
    key: (i) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage, configurable: true, writable: true });
  if (typeof window !== 'undefined' && window !== globalThis) {
    Object.defineProperty(window, 'localStorage', { value: memoryStorage, configurable: true, writable: true });
  }
})();
