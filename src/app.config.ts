// Fork-point #1: rebrand the app by editing this file.
// Everything downstream (manifest, <title>, theme color) reads from here.

export interface AppConfig {
  name: string;
  shortName: string;
  description: string;
  themeColor: string;
  backgroundColor: string;
  accentColor: string;
  purpose: string;
  audience: string;
  display: "standalone" | "fullscreen" | "minimal-ui" | "browser";
  orientation: "portrait" | "portrait" | "landscape";
  lang: string;
  defaultRepo: string; // suggested sync repo; the token is never in the code
}

export const appConfig: AppConfig = {
  name: "simple gym",
  shortName: "gym",
  description: "Rutinas de gimnasio: qué toca hoy, pesos y descansos. Funciona sin internet.",
  themeColor: "#F6F1E8",
  backgroundColor: "#F6F1E8",
  accentColor: "#B8C4A9",

  purpose: "Saber qué entrenar hoy y anotar cada serie.",
  audience: "Quien entrena con pesas y quiere anotar sin fricción.",

  display: "standalone",
  orientation: "portrait",
  lang: "es",
  defaultRepo: "nifalconi/gym-data",
};
