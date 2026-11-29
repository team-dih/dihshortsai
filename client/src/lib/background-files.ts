import { runMediaTransaction } from "./media-store";

export function saveBackgroundFile(id: string, file: File, thumbnail?: Blob) {
  return runMediaTransaction("backgrounds", "readwrite", store => {
    if (thumbnail) store.put(thumbnail, `thumbnail:${id}`);
    return store.put(file, id);
  });
}

export function readBackgroundThumbnail(id: string): Promise<Blob | undefined> {
  return runMediaTransaction("backgrounds", "readonly", store => store.get(`thumbnail:${id}`));
}

export function readBackgroundFile(id: string): Promise<Blob | undefined> {
  return runMediaTransaction("backgrounds", "readonly", (store) => store.get(id));
}

