import { useState } from "react";
import { Icon } from "./icons.tsx";
import NumInput from "./NumInput.tsx";
import { uid, type Exercise, type Routine } from "./store.ts";

interface EditorProps {
  routine: Routine;
  onChange: (r: Routine) => void;
  onDelete: () => void;
  onBack: () => void;
}

type NumField = "sets" | "reps" | "kg" | "step" | "rest";
const FIELDS: Array<[NumField, string]> = [
  ["sets", "Series"], ["reps", "Reps"], ["kg", "Kg al partir"], ["step", "Sube de a (kg)"], ["rest", "Descanso (s)"],
];

export default function Editor({ routine, onChange, onDelete, onBack }: EditorProps) {
  const [sure, setSure] = useState(false);
  const set = (exercises: Exercise[]): void => onChange({ ...routine, exercises });
  const patch = (id: string, p: Partial<Exercise>): void =>
    set(routine.exercises.map(e => (e.id === id ? { ...e, ...p } : e)));
  const up = (i: number): void => {
    const next = [...routine.exercises];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    set(next);
  };

  return (
    <div className="app">
      <div className="back-row"><button className="text-btn" onClick={onBack}><Icon.Back /> Listo</button></div>
      <input className="title-input" aria-label="Nombre de la rutina" value={routine.name}
        placeholder="Nombre de la rutina" onChange={e => onChange({ ...routine, name: e.target.value })} />

      {routine.exercises.map((e, i) => (
        <section key={e.id} className="ex-card">
          <div className="ex-head">
            <input className="task-name-input" aria-label="Nombre del ejercicio" value={e.name}
              placeholder="Ejercicio" onChange={ev => patch(e.id, { name: ev.target.value })} />
            <button className="task-del" disabled={i === 0} aria-label={`Subir ${e.name}`} onClick={() => up(i)}>
              <Icon.Back style={{ transform: "rotate(90deg)" }} />
            </button>
            <button className="task-del" aria-label={`Quitar ${e.name}`}
              onClick={() => set(routine.exercises.filter(x => x.id !== e.id))}><Icon.Trash /></button>
          </div>
          <div className="fields">
            {FIELDS.map(([k, label]) => (
              <label key={k}><span>{label}</span>
                <NumInput value={e[k]} label={`${e.name}: ${label}`} decimal={k === "kg" || k === "step"}
                  min={k === "sets" || k === "reps" ? 1 : 0}
                  onChange={n => patch(e.id, { [k]: k === "sets" ? Math.min(n, 20) : n })} />
              </label>
            ))}
          </div>
        </section>
      ))}

      <button className="add-row" onClick={() => set([...routine.exercises,
        { id: uid(), name: "", sets: 3, reps: 10, kg: 0, step: 2.5, rest: 90 }])}>
        <Icon.Plus /> Agregar ejercicio
      </button>
      <button className="danger-btn" onClick={() => (sure ? onDelete() : setSure(true))}>
        {sure ? "Tocá de nuevo para borrarla" : "Borrar rutina"}
      </button>
    </div>
  );
}
