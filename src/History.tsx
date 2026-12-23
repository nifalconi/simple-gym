import { useState } from "react";
import { Icon } from "./icons.tsx";
import { ago, fmtKg, volume, type Session } from "./store.ts";

interface HistoryProps {
  sessions: Session[];
  onBack: () => void;
  onDelete: (id: string) => void;
}

export default function History({ sessions, onBack, onDelete }: HistoryProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const now = Date.now();
  return (
    <div className="app">
      <div className="back-row"><button className="text-btn" onClick={onBack}><Icon.Back /> Inicio</button></div>
      <h1 className="screen-title">Historial</h1>
      {!sessions.length && <div className="empty">Acá van a aparecer tus entrenamientos.</div>}
      {sessions.map(x => (
        <section key={x.id} className="ex-card">
          <button className="hist-head" aria-expanded={open === x.id}
            onClick={() => { setOpen(open === x.id ? null : x.id); setSure(null); }}>
            <span><b>{x.routineName}</b><br />
              <span className="hint">
                {new Date(x.start).toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" })} · {ago(x.start, now)}
                {x.end && ` · ${Math.max(1, Math.round((x.end - x.start) / 60000))} min`}
              </span></span>
            <span className="count">{Math.round(volume(x)).toLocaleString("es-CL")} kg</span>
          </button>
          {open === x.id && (
            <div>
              {x.exercises.filter(e => e.sets.some(t => t.done)).map(e => (
                <p key={e.exerciseId} className="hist-line">{e.name}<br />
                  <span className="hint">{e.sets.filter(t => t.done).map(t => `${fmtKg(t.kg)}×${t.reps}`).join(" · ")}</span></p>
              ))}
              <button className="danger-btn" onClick={() => (sure === x.id ? onDelete(x.id) : setSure(x.id))}>
                {sure === x.id ? "Tocá de nuevo para borrar" : "Borrar"}
              </button>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
