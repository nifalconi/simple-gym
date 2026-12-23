import { useState } from "react";
import NumInput from "./NumInput.tsx";
import StretchRow from "./StretchRow.tsx";
import { bestRun, cardioStreak, cardioTarget, cardioToday, fmtKg, type Cardio, type Effort, type GymState, type Phase } from "./store.ts";

interface CardioCardProps {
  state: GymState;
  goalKm: number;
  onAdd: (c: Omit<Cardio, "id">) => void;
  onUndo: (id: string) => void;
  onStretch: (p: Phase) => void;
}

const KINDS = ["Caminata", "Trote", "Bici", "Elíptica", "Nado", "Otro"];
const EFFORTS: Array<[Effort, string]> = [["easy", "Suave"], ["ok", "Bien"], ["hard", "Me agotó"]];

export default function CardioCard({ state, goalKm, onAdd, onUndo, onStretch }: CardioCardProps) {
  const now = Date.now();
  const today = cardioToday(state, now);
  const target = cardioTarget(state, now);
  const streak = cardioStreak(state, now);
  const [typed, setTyped] = useState<number | null>(null);
  const [kind, setKind] = useState(state.cardio[0]?.kind ?? KINDS[0]);
  const [km, setKm] = useState(0);
  const best = bestRun(state);
  const [more, setMore] = useState(false);
  const min = typed ?? target;
  const total = today.reduce((n, c) => n + c.min, 0);

  return (
    <section className="ex-card cardio">
      <h2>Cardio de hoy</h2>
      <p className="hint">
        {today.length ? `Hecho: ${total} min. ` : `Meta: ${target} min, sin terminar agotado. `}
        {streak > 1 && `${streak} días seguidos.`}
      </p>
      {goalKm > 0 && (
        <div className="goal">
          <span>{best >= goalKm
            ? `Meta cumplida: ${fmtKg(best)} km sin agotarte`
            : `Correr ${fmtKg(goalKm)} km sin agotarte: vas en ${fmtKg(best)}`}</span>
          <progress max={goalKm} value={Math.min(best, goalKm)} aria-label="Avance hacia la meta" />
        </div>
      )}
      <StretchRow state={state} phase="before" onToggle={onStretch} />
      {today.length > 0 && !more ? (
        <div className="btns">
          <button className="pill quiet" onClick={() => setMore(true)}>Agregar más</button>
          <button className="pill quiet" onClick={() => onUndo(today[0].id)}>Deshacer</button>
        </div>
      ) : (
        <>
          <select className="select wide" aria-label="Tipo de cardio" value={kind} onChange={e => setKind(e.target.value)}>
              {KINDS.map(k => <option key={k}>{k}</option>)}
            </select>
          <div className="set-row">
            <label><NumInput value={min} min={1} label="Minutos de cardio" onChange={setTyped} /> min</label>
            <label><NumInput decimal value={km} label="Kilómetros, opcional" onChange={setKm} /> km</label>
          </div>
          <p className="hint">Los km son opcionales.</p>
          <p className="hint ask">¿Cómo terminaste? Al tocar, queda anotado.</p>
          <div className="btns">
            {EFFORTS.map(([k, label]) => (
              <button key={k} className="pill" onClick={() => {
                onAdd({ at: Date.now(), kind, min, effort: k, ...(km > 0 ? { km } : {}) });
                setTyped(null);
                setKm(0);
                setMore(false);
              }}>{label}</button>
            ))}
          </div>
        </>
      )}
      <StretchRow state={state} phase="after" onToggle={onStretch} />
    </section>
  );
}
