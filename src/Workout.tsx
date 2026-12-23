import { useEffect, useState } from "react";
import { Icon } from "./icons.tsx";
import NumInput from "./NumInput.tsx";
import StretchRow from "./StretchRow.tsx";
import { ago, doneSets, editSet, fmtKg, fmtTime, lastLog, targetFor, type GymState, type Phase, type Session } from "./store.ts";
import { chime } from "./lib/audio.ts";
import { pulse } from "./lib/haptics.ts";
import { useWakeLock } from "./lib/wakelock.ts";

interface WorkoutProps {
  state: GymState;
  session: Session;
  soundOn: boolean;
  onStretch: (p: Phase) => void;
  onChange: (s: Session) => void;
  onFinish: () => void;
  onDiscard: () => void;
  onBack: () => void;
}

const WHY = { first: "primera vez", up: "subís de peso", same: "mismo peso", back: "más suave por la pausa" };

export default function Workout({ state, session, soundOn, onStretch, onChange, onFinish, onDiscard, onBack }: WorkoutProps) {
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [sure, setSure] = useState(false);
  useWakeLock();

  useEffect(() => {
    if (restEnd === null) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n < restEnd) return;
      setRestEnd(null);
      pulse("success");
      if (soundOn) chime();
    }, 250);
    return () => clearInterval(t);
  }, [restEnd, soundOn]);

  const total = session.exercises.reduce((n, e) => n + e.sets.length, 0);
  const done = doneSets(session);
  const routine = state.routines.find(r => r.id === session.routineId);

  const toggle = (i: number, j: number): void => {
    const e = session.exercises[i];
    const willDo = !e.sets[j].done;
    onChange(editSet(session, i, j, { done: willDo }));
    pulse("tap");
    if (willDo && done + 1 < total && e.rest > 0) {
      const n = Date.now();
      setNow(n);
      setRestEnd(n + e.rest * 1000);
    } else setRestEnd(null);
  };

  return (
    <div className="app">
      <div className="back-row">
        <button className="text-btn" onClick={onBack}><Icon.Back /> Inicio</button>
        <span className="count">{done}/{total} series</span>
      </div>
      <h1 className="screen-title">{session.routineName}</h1>
      <StretchRow state={state} phase="before" onToggle={onStretch} />

      {session.exercises.map((e, i) => {
        const prev = lastLog(state, e.exerciseId);
        const plan = routine?.exercises.find(x => x.id === e.exerciseId);
        const why = plan ? WHY[targetFor(state, plan, session.start).why] : "";
        return (
          <section key={e.exerciseId} className="ex-card">
            <h2>{e.name}</h2>
            <p className="hint">
              {prev
                ? `${ago(prev.at, session.start)}: ${prev.log.sets.filter(t => t.done).map(t => `${fmtKg(t.kg)}×${t.reps}`).join(" · ")}${why && ` · ${why}`}`
                : `Meta: ${e.sets.length}×${e.target}. Poné el peso que uses.`}
            </p>
            {e.sets.map((t, j) => (
              <div key={j} className={"set-row" + (t.done ? " done" : "")}>
                <span className="set-n">{j + 1}</span>
                <label><NumInput decimal value={t.kg} label={`${e.name}, serie ${j + 1}, kilos`}
                  onChange={kg => onChange(editSet(session, i, j, { kg }))} /> kg</label>
                <label><NumInput value={t.reps} label={`${e.name}, serie ${j + 1}, repeticiones`}
                  onChange={reps => onChange(editSet(session, i, j, { reps }))} /> reps</label>
                <button className="check" aria-pressed={t.done} aria-label={`${e.name}, serie ${j + 1} hecha`}
                  onClick={() => toggle(i, j)}><Icon.Check /></button>
              </div>
            ))}
          </section>
        );
      })}

      <StretchRow state={state} phase="after" onToggle={onStretch} />
      <button className="danger-btn" onClick={() => (sure ? onDiscard() : setSure(true))}>
        {sure ? "Tocá de nuevo para descartar" : "Descartar entrenamiento"}
      </button>

      <div className="cta-row">
        {restEnd !== null ? (
          <div className="rest-bar" role="timer">
            <span>Descanso <b>{fmtTime((restEnd - now) / 1000)}</b></span>
            <button onClick={() => setRestEnd(restEnd + 15000)}>+15 s</button>
            <button onClick={() => setRestEnd(null)}>Saltar</button>
          </div>
        ) : (
          <button className="cta" disabled={done === 0} onClick={onFinish}><Icon.Check /> Terminar</button>
        )}
      </div>
    </div>
  );
}
