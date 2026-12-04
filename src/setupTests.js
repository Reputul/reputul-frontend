// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// ADDED (session refresh): newer Node versions define their own global `localStorage`/`sessionStorage`, which
// are empty unless Node is started with --localstorage-file, and they hide jsdom's. Give tests working
// in-memory Storage objects. (CHANGED (Google OAuth): now covers sessionStorage too.)
const makeMemoryStorage = () => {
  const store = new Map();
  return {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => store.set(String(k), String(v)),
    removeItem: (k) => store.delete(String(k)),
    clear: () => store.clear(),
    key: (i) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
};

for (const name of ['localStorage', 'sessionStorage']) {
  let works = false;
  try {
    globalThis[name].setItem('__probe__', '1');
    globalThis[name].removeItem('__probe__');
    works = true;
  } catch {
    works = false;
  }
  if (works) continue;

  const memoryStorage = makeMemoryStorage();
  Object.defineProperty(globalThis, name, { value: memoryStorage, configurable: true, writable: true });
  if (typeof window !== 'undefined' && window !== globalThis) {
    Object.defineProperty(window, name, { value: memoryStorage, configurable: true, writable: true });
  }
}
