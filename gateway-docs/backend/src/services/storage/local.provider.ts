import fs from 'fs/promises';
import path from 'path';
import { v4 as uuid } from 'uuid';
import { env } from '../../config/env';
import { IStorageProvider, UploadResult } from './storage.types';

export class LocalStorageProvider implements IStorageProvider {
  private basePath: string;

  constructor() {
    this.basePath = path.resolve(process.cwd(), env.LOCAL_STORAGE_PATH);
  }

  private async ensureDir(dir: string) {
    await fs.mkdir(dir, { recursive: true });
  }

  async upload(params: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    folder?: string;
  }): Promise<UploadResult> {
    const folder = params.folder ?? 'documents';
    const dir = path.join(this.basePath, folder);
    await this.ensureDir(dir);

    const ext = path.extname(params.fileName);
    const safeName = `${uuid()}${ext}`;
    const storageKey = path.join(folder, safeName).replace(/\\/g, '/');
    const fullPath = path.join(this.basePath, storageKey);

    await fs.writeFile(fullPath, params.buffer);

    return {
      fileUrl: `${env.LOCAL_STORAGE_PUBLIC_URL}/${storageKey}`,
      storageKey,
      sizeBytes: params.buffer.length,
    };
  }

  async delete(storageKey: string): Promise<void> {
    const fullPath = path.join(this.basePath, storageKey);
    try {
      await fs.unlink(fullPath);
    } catch {
      // File may already be gone — ignore for idempotency
    }
  }

  async getDownloadUrl(storageKey: string): Promise<string> {
    return `${env.LOCAL_STORAGE_PUBLIC_URL}/${storageKey}`;
  }
}
