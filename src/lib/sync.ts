import type { ExportEnvelope } from '../types';

/**
 * Cloud sync client for the bundled PHP API (public/api.php).
 *
 * The whole workspace — including uploaded photos, which travel as
 * data:image/… URLs — is stored as one JSON document in the hosting's SQL
 * database. Everything still works fully offline via localStorage; the cloud
 * copy is an explicit save/load from Admin → Data & backup.
 */

const API_URL = `${import.meta.env.BASE_URL}api.php`;
const SYNC_KEY_STORAGE = 'karira-sync-key';

export interface CloudMeta {
  /** Server timestamp string (ISO or "YYYY-MM-DD HH:MM:SS" UTC). */
  updatedAt: string | null;
  bytes: number;
}

export function getSyncKey(): string {
  try {
    return window.localStorage.getItem(SYNC_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setSyncKey(key: string): void {
  try {
    if (key) window.localStorage.setItem(SYNC_KEY_STORAGE, key);
    else window.localStorage.removeItem(SYNC_KEY_STORAGE);
  } catch {
    /* storage unavailable — key just won't persist */
  }
}

/** Format the server's "last saved" timestamp for display. */
export function formatCloudTime(value: string | null): string | null {
  if (!value) return null;
  const iso = /[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

async function callApi<T>(action: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const key = getSyncKey();
  if (key) headers.set('X-Sync-Key', key);

  let response: Response;
  try {
    response = await fetch(`${API_URL}?action=${action}`, { ...init, headers });
  } catch {
    throw new Error('Could not reach the sync server — check your connection and try again.');
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    /* non-JSON response (hosting error page, 404, …) */
  }
  const record = body as { success?: boolean; message?: string } | null;

  if (response.status === 401) {
    throw new Error(record?.message ?? 'API key required — enter it in the Cloud database card.');
  }
  if (!response.ok || record?.success !== true) {
    throw new Error(record?.message ?? `The server responded with an unexpected error (${response.status}).`);
  }
  return body as T;
}

/** Last-save info for the status line. Returns null when nothing is stored yet. */
export async function fetchCloudMeta(): Promise<CloudMeta | null> {
  const body = await callApi<{ data: { updatedAt?: string; bytes?: number } | null }>('meta');
  if (!body.data) return null;
  return {
    updatedAt: body.data.updatedAt ?? null,
    bytes: Number(body.data.bytes) || 0,
  };
}

/** Upload the given backup envelope to SQL storage. */
export async function saveToCloud(envelope: ExportEnvelope): Promise<CloudMeta> {
  const body = await callApi<{ data: { updatedAt?: string; bytes?: number } }>('save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(envelope),
  });
  return {
    updatedAt: body.data?.updatedAt ?? new Date().toISOString(),
    bytes: Number(body.data?.bytes) || 0,
  };
}

/** Download the stored backup, or null when the cloud has nothing yet. */
export async function loadFromCloud(): Promise<ExportEnvelope | null> {
  const body = await callApi<{ data: ExportEnvelope | null }>('load');
  return body.data ?? null;
}
