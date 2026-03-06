export const store = new Map<string, any>();

export const db = {
  set: (key: string, value: any) => store.set(key, value),
  get: (key: string) => store.get(key),
  delete: (key: string) => store.delete(key),
  clear: () => store.clear(),
};
