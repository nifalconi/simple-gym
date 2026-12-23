import { afterEach, describe, expect, it, vi } from "vitest";
import * as g from "../store.ts";
import { syncOnce, validRepo } from "../lib/sync.ts";

const at = (d: string): number => new Date(`${d}T18:00:00`).getTime();
const WED = "2026-12-23";

function session(id: string, routineId: string, day: string, kg = 20, reps = 10, done = 3): g.Session {
  const r = g.seed().routines.find(x => x.id === routineId)!;
  const e = r.exercises[0];
  return {
    id, routineId, routineName: r.name, start: at(day), end: at(day) + 3600000,
    exercises: [{ exerciseId: e.id, name: e.name, target: e.reps, rest: e.rest,
      sets: [0, 1, 2].map(i => ({ kg, reps, done: i < done })) }],
  };
}
const withS = (...s: g.Session[]): g.GymState => ({ ...g.seed(), sessions: s });
const press = g.seed().routines[0].exercises[0];

describe("suggestion", () => {
  it("starts with the first routine", () => {
    const s = g.suggest(g.seed(), at(WED));
    expect([s.kind, s.routine?.id, s.daysSince]).toEqual(["train", "empuje", null]);
  });
  it("picks the routine left longest", () => {
    const s = g.suggest(withS(session("b", "tiron", "2026-12-21"), session("a", "empuje", "2026-12-18")), at(WED));
    expect([s.routine?.id, s.daysSince]).toEqual(["piernas", 2]);
  });
  it("respects fixed days, rest days and today already done", () => {
    expect(g.suggest(g.setDay(g.seed(), 3, "piernas", 1), at(WED)).routine?.id).toBe("piernas");
    expect(g.suggest(g.seed(), at("2026-12-24")).kind).toBe("rest");
    expect(g.suggest(withS(session("a", "empuje", WED)), at(WED)).kind).toBe("done");
  });
  it("counts calendar days, not 24 h blocks", () => {
    expect(g.daysBetween(new Date("2026-12-22T23:50:00").getTime(), new Date("2026-12-23T00:10:00").getTime())).toBe(1);
  });
});

describe("weights", () => {
  it("goes up only when every set hit the target", () => {
    expect(g.targetFor(withS(session("a", "empuje", "2026-12-21")), press, at(WED))).toEqual({ kg: 22.5, why: "up" });
    expect(g.targetFor(withS(session("a", "empuje", "2026-12-21", 20, 8)), press, at(WED)).kg).toBe(20);
    expect(g.targetFor(withS(session("a", "empuje", "2026-12-21", 20, 10, 2)), press, at(WED)).kg).toBe(20);
  });
  it("eases off after a break", () => {
    expect(g.targetFor(withS(session("a", "empuje", "2026-12-05", 50)), press, at(WED))).toEqual({ kg: 45, why: "back" });
    expect(g.targetFor(withS(session("a", "empuje", "2026-11-01", 50)), press, at(WED)).kg).toBe(40);
  });
  it("does not invent a weight when none was entered", () => {
    expect(g.targetFor(withS(session("a", "empuje", "2026-12-21", 0)), press, at(WED)).kg).toBe(0);
  });
});

describe("session", () => {
  it("carries a new weight to pending sets only", () => {
    let x = g.startSession(g.seed(), g.seed().routines[0], at(WED)).active!;
    x = g.editSet(x, 0, 0, { done: true });
    x = g.editSet(x, 0, 1, { kg: 30 });
    expect(x.exercises[0].sets.map(t => t.kg)).toEqual([0, 30, 30]);
  });
  it("does not save an empty workout", () => {
    const s = g.startSession(g.seed(), g.seed().routines[0], at(WED));
    expect(g.finishSession(s, at(WED)).sessions).toHaveLength(0);
  });
});

describe("sync", () => {
  afterEach(() => vi.unstubAllGlobals());
  const cfg = { repo: "a/b", token: "t" };
  const b64 = (v: unknown): string => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64");
  const res = (status: number, body: unknown = {}): Response => new Response(JSON.stringify(body), { status });

  it("a new phone recovers the remote plan and history", async () => {
    const remote = g.synced({ ...withS(session("a", "empuje", "2026-12-21")), planAt: 5, routines: [{ id: "x", name: "Tirón ñ", exercises: [] }] });
    const f = vi.fn().mockResolvedValueOnce(res(200, { content: b64(remote), sha: "1" }));
    vi.stubGlobal("fetch", f);
    expect(await syncOnce(cfg, g.seed())).toEqual(remote);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("creates the file, and retries on conflict without losing sessions", async () => {
    const other = g.synced(withS(session("a", "empuje", "2026-12-18")));
    const f = vi.fn()
      .mockResolvedValueOnce(res(404)).mockResolvedValueOnce(res(409))
      .mockResolvedValueOnce(res(200, { content: b64(other), sha: "2" })).mockResolvedValueOnce(res(200));
    vi.stubGlobal("fetch", f);
    const out = await syncOnce(cfg, withS(session("b", "tiron", "2026-12-21")));
    expect(out.sessions.map(x => x.id)).toEqual(["b", "a"]);
    expect(JSON.parse(f.mock.calls[3][1].body).sha).toBe("2");
  });
  it("does not overwrite a damaged file", async () => {
    const f = vi.fn().mockResolvedValue(res(200, { content: b64("{roto"), sha: "1" }));
    vi.stubGlobal("fetch", f);
    await expect(syncOnce(cfg, g.seed())).rejects.toThrow("dañado");
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("deleted sessions stay deleted", () => {
    const s = withS(session("a", "empuje", "2026-12-21"));
    expect(g.merge(g.deleteSession(s, "a"), g.synced(s)).sessions).toHaveLength(0);
  });
  it("validates the repo name", () => {
    expect([validRepo("nifalconi/gym-data"), validRepo("https://github.com/a/b")]).toEqual([true, false]);
  });
});
