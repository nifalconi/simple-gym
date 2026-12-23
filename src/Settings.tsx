import { useState } from "react";
import NumInput from "./NumInput.tsx";
import { usePwaInstall } from "./usePwaInstall.ts";
import { Icon } from "./icons.tsx";
import { ACCENTS, DAYS, type AccentKey, type Prefs, type ThemeMode } from "./constants.ts";
import { validRepo, type SyncConfig } from "./lib/sync.ts";
import type { GymState } from "./store.ts";
import type { SyncStatus } from "./useSync.ts";

interface SettingsProps {
  prefs: Prefs;
  update: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
  state: GymState;
  onDay: (day: number, plan: string) => void;
  sync: SyncStatus;
  syncConfig: SyncConfig | null;
  onSyncConfig: (c: SyncConfig | null) => void;
  onSyncNow: () => void;
  onBack: () => void;
}

const THEMES: Array<[ThemeMode, string]> = [["light", "Claro"], ["dark", "Oscuro"], ["auto", "Auto"]];
const WEEK = [1, 2, 3, 4, 5, 6, 0];

export default function Settings(p: SettingsProps) {
  const pwa = usePwaInstall();
  const [repo, setRepo] = useState(p.syncConfig?.repo ?? "");
  const [token, setToken] = useState("");
  const ready = validRepo(repo.trim()) && token.trim().length > 0;

  return (
    <div className="app">
      <div className="back-row"><button className="text-btn" onClick={p.onBack}><Icon.Back /> Inicio</button></div>
      <h1 className="screen-title">Ajustes</h1>

      <div className="settings-title">Pesas: qué toca cada día</div>
      <div className="settings-group">
        {WEEK.map(d => (
          <label key={d} className="setting-row">
            <span className="name">{DAYS[d]}</span>
            <select className="select" value={p.state.week[d]} onChange={e => p.onDay(d, e.target.value)}>
              <option value="auto">La que toque</option>
              <option value="rest">Sin pesas</option>
              {p.state.routines.map(r => <option key={r.id} value={r.id}>{r.name || "Sin nombre"}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="hint pad">«La que toque» elige la rutina que llevás más tiempo sin hacer. El cardio va todos los días.</p>

      <div className="settings-title">Meta de cardio</div>
      <div className="settings-group">
        <div className="setting-row"><span className="name">Km corriendo sin agotarte</span>
          <div className="short"><NumInput decimal value={p.prefs.goalKm} label="Meta en kilómetros" onChange={n => p.update("goalKm", n)} /></div>
        </div>
      </div>

      <div className="settings-title">Sincronizar con tu bot</div>
      <div className="settings-group block">
        {p.syncConfig ? (
          <>
            <p><b>{p.syncConfig.repo}</b></p>
            <p className={"sync-line " + p.sync.kind}>{p.sync.text}</p>
            <div className="btns">
              <button className="pill" onClick={p.onSyncNow}>Sincronizar ahora</button>
              <button className="pill" onClick={() => p.onSyncConfig(null)}>Quitar token</button>
            </div>
          </>
        ) : (
          <form onSubmit={e => { e.preventDefault(); if (ready) { p.onSyncConfig({ repo: repo.trim(), token: token.trim() }); setToken(""); } }}>
            <label className="field">Repo privado
              <input value={repo} placeholder="usuario/gym-data" autoCapitalize="none" autoCorrect="off" onChange={e => setRepo(e.target.value)} /></label>
            <label className="field">Token de GitHub
              <input type="password" autoComplete="off" value={token} onChange={e => setToken(e.target.value)} /></label>
            <ol className="hint steps">
              <li><a href="https://github.com/new?name=gym-data&visibility=private" target="_blank" rel="noreferrer">Creá un repo privado</a> en tu cuenta de GitHub.</li>
              <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">Creá un token</a>: en «Only select repositories» elegí ese repo, y en permisos, «Contents: Read and write».</li>
              <li>Pegalo acá. Se guarda solo en este teléfono.</li>
            </ol>
            <button className="pill" type="submit" disabled={!ready}>Conectar</button>
          </form>
        )}
      </div>

      <div className="settings-title">Apariencia</div>
      <div className="settings-group">
        <div className="setting-row"><span className="name">Tema</span>
          <div className="seg">{THEMES.map(([k, l]) => (
            <button key={k} className={p.prefs.themeMode === k ? "sel" : ""} onClick={() => p.update("themeMode", k)}>{l}</button>
          ))}</div>
        </div>
        <div className="setting-row"><span className="name">Color</span>
          <div className="swatch-row">{(Object.keys(ACCENTS) as AccentKey[]).map(k => (
            <button key={k} className={"swatch-big " + (p.prefs.accent === k ? "sel" : "")} aria-label={ACCENTS[k].label}
              onClick={() => p.update("accent", k)}>
              <div className="dot" style={{ background: `oklch(0.68 0.11 ${ACCENTS[k].h})` }} />
            </button>
          ))}</div>
        </div>
        <div className="setting-row"><span className="name">Sonido al terminar el descanso</span>
          <button className={"toggle " + (p.prefs.soundOn ? "on" : "")} role="switch" aria-checked={p.prefs.soundOn}
            aria-label="Sonido" onClick={() => p.update("soundOn", !p.prefs.soundOn)} />
        </div>
      </div>

      {!pwa.installed && (
        <div className="settings-group block">
          {pwa.available
            ? <button className="pill" onClick={() => void pwa.install()}>Instalar en el teléfono</button>
            : <p className="hint">Para instalarla: en iPhone, Safari → Compartir → Agregar a inicio. En Android, menú de Chrome → Instalar app.</p>}
        </div>
      )}
    </div>
  );
}
