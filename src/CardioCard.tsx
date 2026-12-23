import { useState } from "react";
import NumInput from "./NumInput.tsx";
import { cardioStreak, cardioTarget, cardioToday, type Cardio, type Effort, type GymState } from "./store.ts";

interface CardioCardProps {
  state: GymState;
  onAdd: (c: Omit<Cardio, "id">) => void;
  onUndo: (id: string) => void;
}

const KINDS = ["Caminata", "Trote", "Bici", "Elíptica", "Nado", "Otro"];
const EFFORTS: Array<[Effort, string]> = [["easy", "Suave"], ["ok", "Bien"], ["hard", "Me agotó"]];

export default function CardioCard({ state, onAdd, onUndo }: CardioCardProps) {
  const now = Date.now();
  const today = cardioToday(state, now);
  const target = cardioTarget(state, now);
  const streak = cardioStreak(state, now);
  const [typed, setTyped] = useState<number | null>(null);
  const [kind, setKind] = useState(state.cardio[0]?.kind ?? KINDS[0]);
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
      {today.length > 0 && !more ? (
        <div className="btns">
          <button className="pill quiet" onClick={() => setMore(true)}>Agregar más</button>
          <button className="pill quiet" onClick={() => onUndo(today[0].id)}>Deshacer</button>
        </div>
      ) : (
        <>
          <div className="set-row">
            <label><NumInput value={min} min={1} label="Minutos de cardio" onChange={setTyped} /> min</label>
            <select className="select" aria-label="Tipo de cardio" value={kind} onChange={e => setKind(e.target.value)}>
              {KINDS.map(k => <option key={k}>{k}</option>)}
            </select>
          </div>
          <p className="hint ask">¿Cómo terminaste? Al tocar, queda anotado.</p>
          <div className="btns">
            {EFFORTS.map(([k, label]) => (
              <button key={k} className="pill" onClick={() => {
                onAdd({ at: Date.now(), kind, min, effort: k });
                setTyped(null);
                setMore(false);
              }}>{label}</button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
