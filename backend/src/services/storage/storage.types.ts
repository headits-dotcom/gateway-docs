export interface UploadResult {
  fileUrl: string;
  storageKey: string;
  sizeBytes: number;
}

export interface IStorageProvider {
  /**
   * Persist a file buffer and return a publicly resolvable URL (or LAN-relative URL).
   */
  upload(params: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    folder?: string;
  }): Promise<UploadResult>;

  /**
   * Delete a file by its storage key (path within the bucket/local dir).
   */
  delete(storageKey: string): Promise<void>;

  /**
   * Generate a (possibly signed) download URL for a stored file.
   */
  getDownloadUrl(storageKey: string): Promise<string>;
}
