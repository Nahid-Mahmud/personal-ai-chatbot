export interface StoredImageRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  name: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: number;
}

const DB_NAME = "aio-chat-media";
const DB_VERSION = 1;
const STORE_NAME = "images";

const fallbackStore = new Map<string, StoredImageRecord>();
let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbSupported(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openMediaDb(): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(new Error("IndexedDB is not available in this environment."));
  }

  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        reject(request.error ?? new Error("Failed to open IndexedDB."));
      };

      request.onblocked = () => {
        dbPromise = null;
        reject(new Error("IndexedDB connection was blocked."));
      };
    } catch (error) {
      dbPromise = null;
      reject(error);
    }
  });

  return dbPromise;
}

/**
 * Persists an image blob record in IndexedDB, falling back to an in-memory map if IndexedDB is unavailable.
 */
export async function saveImageRecord(record: StoredImageRecord): Promise<{ persisted: boolean }> {
  fallbackStore.set(record.id, record);

  if (!isIndexedDbSupported()) {
    return { persisted: false };
  }

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to save image to IndexedDB."));
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB save transaction aborted."));
      tx.objectStore(STORE_NAME).put(record);
    });
    return { persisted: true };
  } catch {
    return { persisted: false };
  }
}

/**
 * Retrieves a single image record by ID from IndexedDB or the in-memory fallback.
 */
export async function getImageRecord(id: string): Promise<StoredImageRecord | null> {
  const fromMemory = fallbackStore.get(id);
  if (fromMemory) {
    return fromMemory;
  }

  if (!isIndexedDbSupported()) {
    return null;
  }

  try {
    const db = await openMediaDb();
    return await new Promise<StoredImageRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as StoredImageRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error("Failed to read image from IndexedDB."));
    });
  } catch {
    return null;
  }
}

/**
 * Batch-fetches image records by ID in a single IndexedDB read transaction.
 */
export async function getImageRecords(ids: string[]): Promise<Record<string, StoredImageRecord>> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  const results: Record<string, StoredImageRecord> = {};

  if (uniqueIds.length === 0) {
    return results;
  }

  const missingIds: string[] = [];
  for (const id of uniqueIds) {
    const fromMemory = fallbackStore.get(id);
    if (fromMemory) {
      results[id] = fromMemory;
    } else {
      missingIds.push(id);
    }
  }

  if (missingIds.length === 0 || !isIndexedDbSupported()) {
    return results;
  }

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to batch-read images from IndexedDB."));

      for (const id of missingIds) {
        const req = store.get(id);
        req.onsuccess = () => {
          const record = req.result as StoredImageRecord | undefined;
          if (record) {
            results[id] = record;
          }
        };
      }
    });
  } catch {
    // Return whatever was resolved in memory
  }

  return results;
}

/**
 * Deletes image records by ID from both the in-memory fallback and IndexedDB.
 */
export async function deleteImageRecords(ids: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return;
  }

  for (const id of uniqueIds) {
    fallbackStore.delete(id);
  }

  if (!isIndexedDbSupported()) {
    return;
  }

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to delete images from IndexedDB."));
      for (const id of uniqueIds) {
        store.delete(id);
      }
    });
  } catch {
    // Ignore storage cleanup errors
  }
}

/**
 * Encodes a Blob as a `data:<mime>;base64,...` data URL.
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to encode image as data URL."));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Failed to read image blob."));
    };
    reader.readAsDataURL(blob);
  });
}

/**
 * Encodes a Blob as a raw base64 string without the `data:...;base64,` prefix.
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  const dataUrl = await blobToDataUrl(blob);
  const commaIndex = dataUrl.indexOf(",");
  return commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
}
