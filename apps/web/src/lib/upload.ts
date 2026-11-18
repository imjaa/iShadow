import type { PresignedUpload } from "@shadowspeak/shared/api";

/**
 * Upload a file straight to storage with a presigned POST (the backend never sees the bytes).
 * XHR rather than fetch so we get upload progress.
 */
export function uploadToStorage(upload: PresignedUpload, file: Blob, onProgress?: (ratio: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (file.size > upload.maxBytes) {
      reject(new Error(`The file is too large (max ${Math.round(upload.maxBytes / 1024 / 1024)} MB)`));
      return;
    }
    const form = new FormData();
    for (const [k, v] of Object.entries(upload.fields)) form.append(k, v);
    form.append("file", file); // must be the last field

    const xhr = new XMLHttpRequest();
    xhr.open("POST", upload.url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      const code = /<Code>([^<]+)<\/Code>/.exec(xhr.responseText)?.[1];
      reject(new Error(code === "EntityTooLarge" ? "The file is too large" : `Upload failed (${code ?? xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(form);
  });
}
