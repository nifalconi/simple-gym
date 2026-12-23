import { useEffect, useState } from "react";

interface NumInputProps {
  value: number;
  onChange: (n: number) => void;
  label: string;
  decimal?: boolean;
  min?: number;
}

const show = (n: number): string => String(n).replace(".", ",");

export default function NumInput({ value, onChange, label, decimal = false, min = 0 }: NumInputProps) {
  const [text, setText] = useState(show(value));
  const parse = (t: string): number => Number(t.replace(",", "."));

  useEffect(() => {
    setText(t => (t !== "" && parse(t) === value ? t : show(value)));
  }, [value]);

  return (
    <input
      className="num"
      inputMode={decimal ? "decimal" : "numeric"}
      aria-label={label}
      value={text}
      onFocus={e => e.target.select()}
      onChange={e => {
        const t = e.target.value;
        if (!(decimal ? /^\d{0,4}([.,]\d{0,2})?$/ : /^\d{0,4}$/).test(t)) return;
        setText(t);
        const n = parse(t);
        if (t !== "" && Number.isFinite(n) && n >= min) onChange(n);
      }}
      onBlur={() => setText(show(value))}
    />
  );
}
