// Training data and the rules that decide what to do today. Pure functions, no DOM.

import { load, save } from "./storage.ts";

// All of nifalconi.github.io shares one localStorage, so every key is prefixed.
const KEY = "simple_gym_v1";

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  kg: number;   // starting weight; after the first log the history takes over
  step: number; // kg added when every set hits the target
  rest: number; // seconds
}

export interface Routine {
  id: string;
  name: string;
  exercises: Exercise[];
}

export interface SetLog {
  kg: number;
  reps: number;
  done: boolean;
}

export interface ExerciseLog {
  exerciseId: string;
  name: string;
  target: number;
  rest: number;
  sets: SetLog[];
}

export interface Session {
  id: string;
  routineId: string;
  routineName: string;
  start: number;
  end: number | null;
  exercises: ExerciseLog[];
}

export type DayPlan = string; // "auto" | "rest" | routine id

export interface SyncedState {
  version: 1;
  routines: Routine[];
  week: DayPlan[]; // 0 = Sunday
  planAt: number;  // last edit of routines/week; 0 = untouched defaults
  sessions: Session[]; // newest first
  deleted: string[];
}

export interface GymState extends SyncedState {
  active: Session | null;
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);

const ex = (id: string, name: string, sets: number, reps: number, step: number, rest: number): Exercise =>
  ({ id, name, sets, reps, kg: 0, step, rest });

export const seed = (): GymState => ({
  version: 1,
  routines: [
    { id: "empuje", name: "Empuje", exercises: [
      ex("press-maquina", "Press de pecho en máquina", 3, 10, 2.5, 90),
      ex("press-inclinado", "Press inclinado con mancuernas", 3, 10, 1, 90),
      ex("laterales", "Elevaciones laterales", 3, 12, 1, 60),
      ex("triceps", "Tríceps en polea", 3, 12, 2.5, 60),
      ex("dead-bug", "Dead bug (por lado)", 3, 8, 0, 45),
    ] },
    { id: "tiron", name: "Tirón", exercises: [
      ex("jalon", "Jalón al pecho", 3, 10, 2.5, 90),
      ex("remo-apoyo", "Remo con apoyo en el pecho", 3, 10, 2.5, 90),
      ex("face-pull", "Face pull", 3, 12, 2.5, 60),
      ex("curl", "Curl de bíceps", 3, 12, 1, 60),
      ex("bird-dog", "Bird dog (por lado)", 3, 8, 0, 45),
    ] },
    { id: "piernas", name: "Piernas", exercises: [
      ex("prensa", "Prensa de piernas", 3, 10, 5, 120),
      ex("femoral", "Curl femoral", 3, 12, 2.5, 75),
      ex("cuadriceps", "Extensión de cuádriceps", 3, 12, 2.5, 75),
      ex("puente", "Puente de glúteos", 3, 12, 2.5, 60),
      ex("pantorrillas", "Pantorrillas", 3, 15, 5, 45),
    ] },
  ],
  week: ["rest", "auto", "rest", "auto", "rest", "auto", "rest"],
  planAt: 0,
  sessions: [],
  deleted: [],
  active: null,
});

export function isSynced(v: unknown): v is SyncedState {
  const s = v as Partial<SyncedState> | null;
  return !!s && s.version === 1 && Array.isArray(s.routines) && Array.isArray(s.sessions)
    && Array.isArray(s.week) && s.week.length === 7 && Array.isArray(s.deleted)
    && typeof s.planAt === "number";
}

export function loadState(): GymState {
  const raw = load<GymState | null>(KEY, null);
  return isSynced(raw) ? { ...raw, active: raw.active ?? null } : seed();
}

export const saveState = (s: GymState): void => save(KEY, s);

// ---- dates ----

export function daysBetween(from: number, to: number): number {
  const a = new Date(from), b = new Date(to);
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
      - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
}

export function ago(from: number, now: number): string {
  const d = daysBetween(from, now);
  return d <= 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`;
}

// ---- what to do today ----

export const lastOf = (s: SyncedState, routineId: string): Session | undefined =>
  s.sessions.find(x => x.routineId === routineId);

export function nextInRotation(s: SyncedState): Routine | null {
  let best: Routine | null = null;
  let bestAt = Infinity;
  for (const r of s.routines) {
    if (!r.exercises.length) continue;
    const at = lastOf(s, r.id)?.start ?? -1;
    if (at < bestAt) { best = r; bestAt = at; }
  }
  return best;
}

export interface Suggestion {
  kind: "train" | "rest" | "done";
  routine: Routine | null;
  daysSince: number | null;
}

export function suggest(s: SyncedState, now: number): Suggestion {
  const last = s.sessions[0];
  const daysSince = last ? daysBetween(last.start, now) : null;
  const plan = s.week[new Date(now).getDay()];
  const fixed = s.routines.find(r => r.id === plan && r.exercises.length > 0);
  const routine = fixed ?? nextInRotation(s);
  const kind = daysSince === 0 ? "done" : plan === "rest" ? "rest" : "train";
  return { kind, routine, daysSince };
}

// ---- weights ----

export interface Target {
  kg: number;
  why: "first" | "up" | "same" | "back";
}

export function lastLog(s: SyncedState, exerciseId: string): { log: ExerciseLog; at: number } | null {
  for (const x of s.sessions) {
    const log = x.exercises.find(e => e.exerciseId === exerciseId && e.sets.some(t => t.done));
    if (log) return { log, at: x.start };
  }
  return null;
}

export function targetFor(s: SyncedState, e: Exercise, now: number): Target {
  const prev = lastLog(s, e.id);
  if (!prev) return { kg: e.kg, why: "first" };
  const kg = Math.max(...prev.log.sets.filter(t => t.done).map(t => t.kg));
  if (kg <= 0) return { kg: Math.max(0, e.kg), why: "same" };
  const gap = daysBetween(prev.at, now);
  if (gap >= 14) {
    const unit = e.step > 0 ? e.step : 0.5;
    const eased = Math.floor((kg * (gap >= 28 ? 0.8 : 0.9)) / unit) * unit;
    return { kg: Math.round(Math.max(unit, eased) * 100) / 100, why: "back" };
  }
  const complete = prev.log.sets.every(t => t.done && t.kg >= kg && t.reps >= prev.log.target);
  return complete && e.step > 0
    ? { kg: Math.round((kg + e.step) * 100) / 100, why: "up" }
    : { kg, why: "same" };
}

export function startSession(s: GymState, r: Routine, now: number): GymState {
  return {
    ...s,
    active: {
      id: uid(), routineId: r.id, routineName: r.name, start: now, end: null,
      exercises: r.exercises.map(e => ({
        exerciseId: e.id, name: e.name, target: e.reps, rest: e.rest,
        sets: Array.from({ length: e.sets }, () => ({ kg: targetFor(s, e, now).kg, reps: e.reps, done: false })),
      })),
    },
  };
}

// A new weight carries over to the sets still to do.
export function editSet(x: Session, exIdx: number, setIdx: number, patch: Partial<SetLog>): Session {
  return {
    ...x,
    exercises: x.exercises.map((e, i) => i !== exIdx ? e : {
      ...e,
      sets: e.sets.map((t, j) => {
        if (j === setIdx) return { ...t, ...patch };
        if (j > setIdx && !t.done && patch.kg !== undefined) return { ...t, kg: patch.kg };
        return t;
      }),
    }),
  };
}

export const doneSets = (x: Session): number =>
  x.exercises.reduce((n, e) => n + e.sets.filter(t => t.done).length, 0);

export const volume = (x: Session): number =>
  x.exercises.reduce((n, e) => n + e.sets.reduce((m, t) => m + (t.done ? t.kg * t.reps : 0), 0), 0);

export function finishSession(s: GymState, now: number): GymState {
  if (!s.active || doneSets(s.active) === 0) return { ...s, active: null };
  return { ...s, active: null, sessions: [{ ...s.active, end: now }, ...s.sessions] };
}

export function deleteSession(s: GymState, id: string): GymState {
  return { ...s, sessions: s.sessions.filter(x => x.id !== id), deleted: [...s.deleted, id] };
}

export function saveRoutine(s: GymState, r: Routine, now: number): GymState {
  const exists = s.routines.some(x => x.id === r.id);
  return { ...s, planAt: now, routines: exists ? s.routines.map(x => x.id === r.id ? r : x) : [...s.routines, r] };
}

export function deleteRoutine(s: GymState, id: string, now: number): GymState {
  return {
    ...s, planAt: now,
    routines: s.routines.filter(r => r.id !== id),
    week: s.week.map(d => d === id ? "auto" : d),
  };
}

export function setDay(s: GymState, day: number, plan: DayPlan, now: number): GymState {
  return { ...s, planAt: now, week: s.week.map((d, i) => i === day ? plan : d) };
}

// ---- merge with the synced copy ----

export function synced(s: SyncedState): SyncedState {
  const { version, routines, week, planAt, sessions, deleted } = s;
  return { version, routines, week, planAt, sessions, deleted };
}

export function merge(local: GymState, remote: SyncedState): GymState {
  const deleted = [...new Set([...remote.deleted, ...local.deleted])];
  const byId = new Map<string, Session>();
  for (const x of [...remote.sessions, ...local.sessions]) if (!deleted.includes(x.id)) byId.set(x.id, x);
  const plan = remote.planAt > local.planAt ? remote : local;
  return {
    version: 1, active: local.active, deleted,
    routines: plan.routines, week: plan.week, planAt: plan.planAt,
    sessions: [...byId.values()].sort((a, b) => b.start - a.start),
  };
}

export const fmtKg = (n: number): string => String(Math.round(n * 100) / 100).replace(".", ",");

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
