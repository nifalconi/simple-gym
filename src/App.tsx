import { useEffect, useState } from "react";
import Home from "./Home.tsx";
import Workout from "./Workout.tsx";
import Editor from "./Editor.tsx";
import History from "./History.tsx";
import Settings from "./Settings.tsx";
import { ACCENTS, DEFAULTS, type Prefs, type Theme, type ThemeMode } from "./constants.ts";
import { load, remove, save } from "./storage.ts";
import { SYNC_KEY, type SyncConfig } from "./lib/sync.ts";
import { useSync } from "./useSync.ts";
import * as store from "./store.ts";
import type { AppConfig } from "./app.config.ts";

const PREFS_KEY = "simple_gym_prefs";

function useResolvedTheme(mode: ThemeMode): Theme {
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const fn = (e: MediaQueryListEvent): void => setDark(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return mode === "auto" ? (dark ? "dark" : "light") : mode;
}

type View = { name: "home" | "workout" | "history" | "settings" } | { name: "editor"; id: string };

interface AppProps {
  appConfig: AppConfig;
}

export default function App({ appConfig }: AppProps) {
  const [prefs, setPrefs] = useState<Prefs>(() => ({ ...DEFAULTS, ...load<Partial<Prefs>>(PREFS_KEY, {}) }));
  const [state, setState] = useState<store.GymState>(store.loadState);
  const [cfg, setCfg] = useState<SyncConfig | null>(() => load<SyncConfig | null>(SYNC_KEY, null));
  const [view, setView] = useState<View>(() => ({ name: state.active ? "workout" : "home" }));
  const [, tick] = useState(0);
  const theme = useResolvedTheme(prefs.themeMode);
  const { status, syncNow } = useSync(state, setState, cfg);

  useEffect(() => save(PREFS_KEY, prefs), [prefs]);
  useEffect(() => store.saveState(state), [state]);
  useEffect(() => { void navigator.storage?.persist?.(); }, []);

  // An installed app can stay open for days: refresh "today" on return.
  useEffect(() => {
    const fn = (): void => { if (document.visibilityState === "visible") tick(n => n + 1); };
    document.addEventListener("visibilitychange", fn);
    return () => document.removeEventListener("visibilitychange", fn);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.setProperty("--accent-h", String(ACCENTS[prefs.accent].h));
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#1F1E1A" : appConfig.themeColor);
  }, [theme, prefs.accent, appConfig.themeColor]);

  const stretch = (p: store.Phase): void => setState(s => store.toggleStretch(s, p, Date.now()));
  const home = (): void => setView({ name: "home" });
  const changeSync = (c: SyncConfig | null): void => {
    if (c) save(SYNC_KEY, c);
    else remove(SYNC_KEY);
    setCfg(c);
  };
  const editing = view.name === "editor" ? state.routines.find(r => r.id === view.id) : undefined;

  if (view.name === "workout" && state.active) return (
    <Workout state={state} session={state.active} soundOn={prefs.soundOn} onStretch={stretch}
      onChange={active => setState(s => ({ ...s, active }))}
      onFinish={() => { setState(s => store.finishSession(s, Date.now())); home(); }}
      onDiscard={() => { setState(s => ({ ...s, active: null })); home(); }}
      onBack={home} />
  );
  if (editing) return (
    <Editor routine={editing} onBack={home}
      onChange={r => setState(s => store.saveRoutine(s, r, Date.now()))}
      onDelete={() => { setState(s => store.deleteRoutine(s, editing.id, Date.now())); home(); }} />
  );
  if (view.name === "history") return (
    <History sessions={state.sessions} cardio={state.cardio} onBack={home} onDelete={id => setState(s => store.deleteSession(s, id))} />
  );
  if (view.name === "settings") return (
    <Settings prefs={prefs} update={(k, v) => setPrefs(p => ({ ...p, [k]: v }))}
      state={state} onDay={(d, plan) => setState(s => store.setDay(s, d, plan, Date.now()))}
      sync={status} syncConfig={cfg} onSyncConfig={changeSync} onSyncNow={syncNow} onBack={home} />
  );
  return (
    <Home state={state} sync={status} goalKm={prefs.goalKm} onStretch={stretch}
      onCardio={c => setState(s => store.addCardio(s, c))}
      onUndoCardio={id => setState(s => store.deleteCardio(s, id))}
      onStart={r => { setState(s => store.startSession(s, r, Date.now())); setView({ name: "workout" }); }}
      onResume={() => setView({ name: "workout" })}
      onEdit={id => setView({ name: "editor", id })}
      onNew={() => {
        const id = store.uid();
        setState(s => store.saveRoutine(s, { id, name: "", exercises: [] }, Date.now()));
        setView({ name: "editor", id });
      }}
      onHistory={() => setView({ name: "history" })}
      onSettings={() => setView({ name: "settings" })} />
  );
}
