// Keeps the screen on while mounted. The OS drops the lock when the app is hidden,
// so it is requested again on return.
import { useEffect } from "react";

export function useWakeLock(): void {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    const ask = async (): Promise<void> => {
      if (document.visibilityState !== "visible") return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (alive) lock = l;
        else void l.release();
      } catch { /* low battery or denied */ }
    };
    const onVisible = (): void => { void ask(); };
    void ask();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, []);
}
