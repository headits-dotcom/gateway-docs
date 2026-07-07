import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { v4 as uuid } from 'uuid';
import path from 'path';
import { env } from '../../config/env';
import { IStorageProvider, UploadResult } from './storage.types';

export class SupabaseStorageProvider implements IStorageProvider {
  private client: SupabaseClient;
  private bucket: string;

  constructor() {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_STORAGE_BUCKET) {
      throw new Error(
        'Supabase storage selected but SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_STORAGE_BUCKET are not set.'
      );
    }
    this.client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    this.bucket = env.SUPABASE_STORAGE_BUCKET;
  }

  async upload(params: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    folder?: string;
  }): Promise<UploadResult> {
    const folder = params.folder ?? 'documents';
    const ext = path.extname(params.fileName);
    const storageKey = `${folder}/${uuid()}${ext}`;

    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(storageKey, params.buffer, {
        contentType: params.mimeType,
        upsert: false,
      });

    if (error) throw new Error(`Supabase upload failed: ${error.message}`);

    const { data } = this.client.storage.from(this.bucket).getPublicUrl(storageKey);

    return {
      fileUrl: data.publicUrl,
      storageKey,
      sizeBytes: params.buffer.length,
    };
  }

  async delete(storageKey: string): Promise<void> {
    await this.client.storage.from(this.bucket).remove([storageKey]);
  }

  async getDownloadUrl(storageKey: string): Promise<string> {
    const { data } = this.client.storage.from(this.bucket).getPublicUrl(storageKey);
    return data.publicUrl;
  }
}
