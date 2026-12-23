import { Icon } from "./icons.tsx";
import { stretchToday, type GymState, type Phase } from "./store.ts";

interface StretchRowProps {
  state: GymState;
  phase: Phase;
  onToggle: (phase: Phase) => void;
}

const TEXT: Record<Phase, { title: string; moves: string[] }> = {
  before: {
    title: "Antes: soltar el cuerpo, 3 min",
    moves: ["Marcha en el lugar, 1 min", "Círculos de cadera, 10 por lado", "Balanceo de piernas, 10 por lado",
      "Círculos de tobillos, 10 por lado", "Círculos de hombros, 10 hacia atrás"],
  },
  after: {
    title: "Después: elongar, 5 min",
    moves: ["Pantorrillas contra la pared", "Parte de adelante del muslo", "Parte de atrás del muslo",
      "Glúteos", "Pecho en el marco de una puerta", "30 segundos por lado, sin rebotar y sin dolor"],
  },
};

export default function StretchRow({ state, phase, onToggle }: StretchRowProps) {
  const done = !!stretchToday(state, phase, Date.now());
  const { title, moves } = TEXT[phase];
  return (
    <div className={"set-row stretch" + (done ? " done" : "")}>
      <details>
        <summary>{title}</summary>
        <ul>{moves.map(m => <li key={m}>{m}</li>)}</ul>
      </details>
      <button className="check" aria-pressed={done} aria-label={`${title}, hecho`} onClick={() => onToggle(phase)}>
        <Icon.Check />
      </button>
    </div>
  );
}
