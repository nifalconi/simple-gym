// Runs a sync on open, after changes, and when the connection comes back.

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { syncOnce, SyncError, type SyncConfig } from "./lib/sync.ts";
import { merge, synced, type GymState } from "./store.ts";

export interface SyncStatus {
  kind: "off" | "syncing" | "ok" | "error";
  text: string;
}

export function useSync(
  state: GymState, setState: Dispatch<SetStateAction<GymState>>, cfg: SyncConfig | null,
): { status: SyncStatus; syncNow: () => void } {
  const [status, setStatus] = useState<SyncStatus>({ kind: "off", text: "" });
  const latest = useRef(state);
  latest.current = state;
  const busy = useRef(false);
  const again = useRef(false);
  const lastSynced = useRef("");

  const run = useCallback(async (): Promise<void> => {
    if (!cfg) return;
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    setStatus({ kind: "syncing", text: "Sincronizando…" });
    try {
      const remote = await syncOnce(cfg, latest.current);
      lastSynced.current = JSON.stringify(remote);
      setState(s => merge(s, remote));
      const t = new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });
      setStatus({ kind: "ok", text: `Sincronizado a las ${t}` });
    } catch (e) {
      setStatus({ kind: "error", text: e instanceof SyncError ? e.message : "No se pudo sincronizar." });
    } finally {
      busy.current = false;
      if (again.current) { again.current = false; void run(); }
    }
  }, [cfg, setState]);

  useEffect(() => {
    if (!cfg) { setStatus({ kind: "off", text: "" }); return; }
    void run();
    const go = (): void => { void run(); };
    window.addEventListener("online", go);
    return () => window.removeEventListener("online", go);
  }, [cfg, run]);

  const { routines, week, sessions, deleted, cardio, stretches } = state;
  useEffect(() => {
    if (!cfg || JSON.stringify(synced(latest.current)) === lastSynced.current) return;
    const t = setTimeout(() => void run(), 1500);
    return () => clearTimeout(t);
  }, [routines, week, sessions, deleted, cardio, stretches, cfg, run]);

  return { status, syncNow: () => void run() };
}
