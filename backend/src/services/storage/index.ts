import { env } from '../../config/env';
import { IStorageProvider } from './storage.types';
import { LocalStorageProvider } from './local.provider';
import { SupabaseStorageProvider } from './supabase.provider';

let instance: IStorageProvider | null = null;

/**
 * Returns the active storage provider based on STORAGE_PROVIDER env variable.
 * This is the ONLY place that needs to know about the switch between
 * LAN (local disk) and internet (Supabase Storage) deployments.
 */
export function getStorageProvider(): IStorageProvider {
  if (instance) return instance;

  instance =
    env.STORAGE_PROVIDER === 'SUPABASE' ? new SupabaseStorageProvider() : new LocalStorageProvider();

  return instance;
}

export * from './storage.types';
