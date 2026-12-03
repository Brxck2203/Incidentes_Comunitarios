import assert from 'node:assert/strict';
import { CITIZEN_DB_NAME, CITIZEN_STORE_NAME } from '../../src/services/citizenAuth.js';

export function setupMultiDbEnvironment() {
  const storageMap = new Map();
  globalThis.localStorage = {
    getItem: (key) => (storageMap.has(key) ? storageMap.get(key) : null),
    setItem: (key, value) => storageMap.set(key, String(value)),
    removeItem: (key) => storageMap.delete(key),
  };

  const dbs = {
    'reporte-ciudadano': {
      version: 0,
      keyField: 'ticket',
      storeName: 'reports',
      records: new Map(),
      indexes: new Set(),
    },
    [CITIZEN_DB_NAME]: {
      version: 0,
      keyField: 'id',
      storeName: CITIZEN_STORE_NAME,
      records: new Map(),
      indexes: new Set(),
    },
  };

  const indexedDBMock = {
    open(dbName, requestedVersion) {
      const target = dbs[dbName];
      assert.ok(target, `Base inesperada: ${dbName}`);

      const storeMeta = {
        indexNames: { contains: (index) => target.indexes.has(index) },
        createIndex: (index) => target.indexes.add(index),
      };

      const dbHandle = {
        objectStoreNames: {
          contains: (name) => name === target.storeName && target.version >= 1,
        },
        close: () => {},
        createObjectStore(name) {
          assert.equal(name, target.storeName);
          return storeMeta;
        },
        transaction(storeName) {
          assert.equal(storeName, target.storeName);
          let pending = 0;
          let timer = null;
          let aborted = false;

          const tx = {
            oncomplete: null,
            onabort: null,
            onerror: null,
            abort() {
              if (aborted) return;
              aborted = true;
              if (timer) clearTimeout(timer);
              setTimeout(() => tx.onabort?.(), 0);
            },
            objectStore() {
              const runAsync = (fn) => {
                const request = { onsuccess: null, onerror: null, transaction: tx };
                pending += 1;
                if (timer) clearTimeout(timer);
                setTimeout(() => {
                  if (aborted) return;
                  try {
                    request.result = fn();
                    request.onsuccess?.();
                  } catch (error) {
                    request.error = error;
                    request.onerror?.();
                  }
                  pending -= 1;
                  if (pending === 0 && !aborted) {
                    timer = setTimeout(() => tx.oncomplete?.(), 0);
                  }
                }, 0);
                return request;
              };

              return {
                get: (key) => runAsync(() => target.records.get(key)),
                getAll: () => runAsync(() => Array.from(target.records.values())),
                add: (value) =>
                  runAsync(() => {
                    const key = value[target.keyField];
                    if (target.records.has(key)) throw new Error('duplicate key');
                    target.records.set(key, value);
                    return key;
                  }),
                put: (value) =>
                  runAsync(() => {
                    const key = value[target.keyField];
                    target.records.set(key, value);
                    return key;
                  }),
                index: (name) => ({
                  getAll: (filterValue) =>
                    runAsync(() =>
                      Array.from(target.records.values()).filter(
                        (item) => item[name] === filterValue,
                      ),
                    ),
                }),
              };
            },
          };
          return tx;
        },
      };

      const openRequest = {
        result: dbHandle,
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      };
      setTimeout(() => {
        if (requestedVersion > target.version) {
          openRequest.transaction = { objectStore: () => storeMeta };
          openRequest.onupgradeneeded?.();
          target.version = requestedVersion;
        }
        openRequest.onsuccess?.();
      }, 0);
      return openRequest;
    },
  };

  globalThis.window = { indexedDB: indexedDBMock };
  globalThis.indexedDB = indexedDBMock;
  return { dbs, storageMap };
}
