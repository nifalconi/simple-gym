export type AccentKey = "green" | "orange" | "pink" | "blue" | "purple";
export type ThemeMode = "light" | "dark" | "auto";
export type Theme = "light" | "dark";

export interface Accent {
  label: string;
  hex: string;
  h: number;
}

export const ACCENTS: Record<AccentKey, Accent> = {
  green:  { label: "Verde",   hex: "#8FB89B", h: 145 },
  orange: { label: "Sol",     hex: "#C9B079", h: 55  },
  pink:   { label: "Coral",   hex: "#D49D9B", h: 10  },
  blue:   { label: "Cielo",   hex: "#93AED1", h: 240 },
  purple: { label: "Violeta", hex: "#B89FC5", h: 300 },
};

export interface Prefs {
  accent: AccentKey;
  themeMode: ThemeMode;
  soundOn: boolean;
  goalKm: number; // 0 hides the running goal
}

export const DEFAULTS: Prefs = { accent: "blue", themeMode: "auto", soundOn: true, goalKm: 3 };

export const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
