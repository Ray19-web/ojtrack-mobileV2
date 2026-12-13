import { createContext, useContext, useCallback } from 'react';

export const Ctx = createContext(null);

export const useApp = () => useContext(Ctx);

export function usePersist(key, init) {
  const { store, setStore } = useApp();
  const val = key in store ? store[key] : init;
  const set = useCallback((v) => setStore((p) => ({ ...p, [key]: typeof v === 'function' ? v(key in p ? p[key] : init) : v })), [key]); // eslint-disable-line
  return [val, set];
}
