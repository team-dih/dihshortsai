import { useEffect, useState } from "react";

export type Asset<T extends Blob> = { blob: T; url: string };

/** A blob with an object URL that is released when the blob is replaced or the component unmounts. */
export function useAsset<T extends Blob>() {
  const [asset, setAsset] = useState<Asset<T>>();
  useEffect(() => () => {
    if (asset) URL.revokeObjectURL(asset.url);
  }, [asset]);
  return [asset, (blob?: T) => setAsset(blob && { blob, url: URL.createObjectURL(blob) })] as const;
}
