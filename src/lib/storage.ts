/**
 * Single storage layer for everything that reflects the learner.
 *
 * Components never touch localStorage / IndexedDB directly: they call the store,
 * the store calls this adapter. Swapping in a Supabase-backed adapter later means
 * implementing this interface once (see README, "Adding accounts and sync").
 */
export type StorageKind = "indexeddb" | "localstorage" | "memory";

export interface StateStorage {
  kind: StorageKind;
  load(): Promise<unknown | null>;
  save(value: unknown): Promise<void>;
  clear(): Promise<void>;
  describe(): string;
}

const DB_NAME = "eshaara";
const DB_VERSION = 1;
const STORE = "state";
const KEY = "learner-state";
const LS_KEY = "eshaara:state:v1";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("no-indexeddb"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("idb-open-failed"));
    req.onblocked = () => reject(new Error("idb-blocked"));
  });
}

async function idbGet(): Promise<unknown | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function idbPut(value: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function idbDelete(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

const memory: { value: unknown | null } = { value: null };

function hasLocalStorage(): boolean {
  try {
    const k = "__eshaara_probe__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

function createIdbStorage(): StateStorage {
  return {
    kind: "indexeddb",
    describe: () => "IndexedDB (تخزين دائم في المتصفح)",
    async load() {
      return idbGet();
    },
    async save(value) {
      await idbPut(value);
    },
    async clear() {
      await idbDelete();
    },
  };
}

function createLocalStorage(): StateStorage {
  return {
    kind: "localstorage",
    describe: () => "localStorage (احتياطي)",
    async load() {
      const raw = window.localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : null;
    },
    async save(value) {
      window.localStorage.setItem(LS_KEY, JSON.stringify(value));
    },
    async clear() {
      window.localStorage.removeItem(LS_KEY);
    },
  };
}

function createMemoryStorage(): StateStorage {
  return {
    kind: "memory",
    describe: () => "ذاكرة مؤقتة (التخزين مش متاح في المتصفح ده)",
    async load() {
      return memory.value;
    },
    async save(value) {
      memory.value = value;
    },
    async clear() {
      memory.value = null;
    },
  };
}

let adapter: StateStorage | null = null;

export async function getStorage(): Promise<StateStorage> {
  if (adapter) return adapter;
  if (typeof window === "undefined") return createMemoryStorage();
  try {
    await idbGet();
    adapter = createIdbStorage();
    return adapter;
  } catch {
    adapter = hasLocalStorage() ? createLocalStorage() : createMemoryStorage();
    return adapter;
  }
}

export async function storageInfo(): Promise<string> {
  const s = await getStorage();
  return s.describe();
}
