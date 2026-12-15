const mediaCache = new Map<string, { value: unknown; bytes: number }>();
const pendingReads = new Map<string, Promise<unknown>>();
const mediaCacheLimit = 32 * 1024 * 1024;
let cachedBytes = 0;

// Audio and image IDs identify immutable assets. Callers still own their object URLs.
export async function readCachedMedia<T extends Blob | { blob: Blob }>(
  storeName: "speech" | "images" | "music", id: string,
): Promise<T | undefined> {
  const key = `${storeName}:${id}`;
  const cached = mediaCache.get(key);
  if (cached) {
    mediaCache.delete(key);
    mediaCache.set(key, cached);
    return cached.value as T;
  }
  const pending = pendingReads.get(key);
  if (pending) return pending as Promise<T | undefined>;
  const read = runMediaTransaction<T | undefined>(storeName, "readonly", store => store.get(id)).then(value => {
    if (!value) return undefined;
    const bytes = value instanceof Blob ? value.size : value.blob.size;
    if (bytes > mediaCacheLimit) return value;
    while (cachedBytes + bytes > mediaCacheLimit || mediaCache.size >= 128) {
      const oldest = mediaCache.keys().next().value!;
      cachedBytes -= mediaCache.get(oldest)!.bytes;
      mediaCache.delete(oldest);
    }
    mediaCache.set(key, { value, bytes });
    cachedBytes += bytes;
    return value;
  }).finally(() => pendingReads.delete(key));
  pendingReads.set(key, read);
  return read;
}

export async function runMediaTransaction<T>(
  storeName: "backgrounds" | "speech" | "images" | "music",
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("shorts-studio-media", 4);
    request.onupgradeneeded = () => {
      for (const name of ["backgrounds", "speech", "images", "music"]) {
        if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = operation(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}



/** Deletes every uploaded and generated file (backgrounds, voiceovers, images, music) kept in this browser. */
export async function clearMedia(): Promise<void> {
  for (const name of ["backgrounds", "speech", "images", "music"] as const) {
    await runMediaTransaction(name, "readwrite", store => store.clear());
  }
  mediaCache.clear();
  cachedBytes = 0;
}
