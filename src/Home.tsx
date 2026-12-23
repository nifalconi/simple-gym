import { Icon } from "./icons.tsx";
import CardioCard from "./CardioCard.tsx";
import { ago, lastOf, suggest, type Cardio, type GymState, type Phase, type Routine } from "./store.ts";
import type { SyncStatus } from "./useSync.ts";

interface HomeProps {
  state: GymState;
  sync: SyncStatus;
  goalKm: number;
  onStretch: (p: Phase) => void;
  onCardio: (c: Omit<Cardio, "id">) => void;
  onUndoCardio: (id: string) => void;
  onStart: (r: Routine) => void;
  onResume: () => void;
  onEdit: (id: string) => void;
  onNew: () => void;
  onHistory: () => void;
  onSettings: () => void;
}

export default function Home({ state, sync, goalKm, onStretch, onCardio, onUndoCardio, onStart, onResume, onEdit, onNew, onHistory, onSettings }: HomeProps) {
  const now = Date.now();
  const s = suggest(state, now);
  const last = state.sessions[0];
  const weekCount = state.sessions.filter(x => now - x.start < 7 * 86400000).length;
  const title = state.active ? state.active.routineName
    : s.kind === "done" ? "Pesas listas"
    : s.kind === "rest" ? "Hoy sin pesas"
    : s.routine?.name ?? "Creá una rutina";
  const back = s.daysSince !== null && s.daysSince >= 14;

  return (
    <div className="app">
      <div className="topbar">
        <div className="brand"><div className="brand-dot" aria-hidden />Simple Gym</div>
        <div className="topbar-actions">
          <button className="icon-btn" aria-label="Historial" onClick={onHistory}><Icon.History /></button>
          <button className="icon-btn" aria-label="Ajustes" onClick={onSettings}><Icon.Settings /></button>
        </div>
      </div>

      <div className="today">
        <span className="kicker">{state.active ? "Entrenamiento en curso" : "Hoy"}</span>
        <h1>{title}</h1>
        <p>
          {last ? `Últimas pesas: ${ago(last.start, now)}, ${last.routineName}. ` : "Todavía no hay entrenamientos de pesas. "}
          {last && `${weekCount} en los últimos 7 días.`}
        </p>
        {back && !state.active && <p>Volvés después de una pausa: los pesos parten más bajos.</p>}
        {state.active
          ? <button className="cta" onClick={onResume}><Icon.Play /> Seguir</button>
          : s.routine && (
            <button className={"cta" + (s.kind === "train" ? "" : " soft")} onClick={() => s.routine && onStart(s.routine)}>
              <Icon.Play /> {s.kind === "train" ? "Empezar" : `Hacer ${s.routine.name} igual`}
            </button>
          )}
      </div>

      <CardioCard state={state} onAdd={onCardio} onUndo={onUndoCardio} goalKm={goalKm} onStretch={onStretch} />

      <div className="settings-title">Rutinas de pesas</div>
      <div className="routine-list">
        {state.routines.map(r => {
          const l = lastOf(state, r.id);
          return (
            <div key={r.id} className="routine-row">
              <button className="row-main" onClick={() => onEdit(r.id)} aria-label={`Editar ${r.name}`}>
                <span className="nm">{r.name}</span>
                <span className="meta">{r.exercises.length} ejercicios · {l ? ago(l.start, now) : "nunca"}</span>
              </button>
              <button className="play-btn" aria-label={`Empezar ${r.name}`}
                disabled={!r.exercises.length || !!state.active} onClick={() => onStart(r)}><Icon.Play /></button>
            </div>
          );
        })}
      </div>
      <button className="add-row" onClick={onNew}><Icon.Plus /> Nueva rutina</button>
      {sync.kind !== "off" && <p className={"sync-line " + sync.kind}>{sync.text}</p>}
    </div>
  );
}
