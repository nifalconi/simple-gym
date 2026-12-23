// Optional sync with one JSON file in a private GitHub repo. The token lives only
// in this phone's storage; the app works the same without it.

import { isSynced, merge, synced, type GymState, type SyncedState } from "../store.ts";

export interface SyncConfig {
  repo: string; // "owner/name"
  token: string;
}

export const SYNC_KEY = "simple_gym_sync";
export const FILE = "gym.json";

export class SyncError extends Error {}

export const validRepo = (r: string): boolean => /^[\w.-]+\/[\w.-]+$/.test(r);

function encode(text: string): string {
  let bin = "";
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin);
}

function decode(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

function explain(status: number): string {
  if (status === 401) return "GitHub no aceptó el token: puede estar vencido o mal pegado.";
  if (status === 403 || status === 404) return "El token no tiene permiso para escribir en ese repo.";
  return `GitHub respondió ${status}. Se reintenta más tarde.`;
}

async function call(cfg: SyncConfig, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`https://api.github.com/repos/${cfg.repo}/contents/${FILE}`, {
      ...init,
      cache: "no-store",
      headers: { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json" },
    });
  } catch {
    throw new SyncError("Sin conexión. Queda guardado en el teléfono.");
  }
}

async function pull(cfg: SyncConfig): Promise<{ data: SyncedState | null; sha?: string }> {
  const res = await call(cfg, { method: "GET" });
  if (res.status === 404) return { data: null };
  if (!res.ok) throw new SyncError(explain(res.status));
  const body = (await res.json()) as { content: string; sha: string };
  let data: unknown;
  try { data = JSON.parse(decode(body.content)); } catch { data = null; }
  // Never overwrite a copy we can't read.
  if (!isSynced(data)) throw new SyncError(`${FILE} en GitHub está dañado; no lo toqué.`);
  return { data, sha: body.sha };
}

/** Pulls, merges and pushes if needed. Returns the remote content after syncing. */
export async function syncOnce(cfg: SyncConfig, local: GymState): Promise<SyncedState> {
  for (let attempt = 0; ; attempt++) {
    const { data, sha } = await pull(cfg);
    const next = synced(data ? merge(local, data) : local);
    if (data && JSON.stringify(synced(data)) === JSON.stringify(next)) return next;
    const res = await call(cfg, {
      method: "PUT",
      body: JSON.stringify({ message: "simple gym: sync", content: encode(JSON.stringify(next, null, 1)), sha }),
    });
    if (res.ok) return next;
    if (res.status === 409 && attempt < 2) continue;
    throw new SyncError(explain(res.status));
  }
}
