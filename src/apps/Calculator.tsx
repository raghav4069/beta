import { useState } from "react";
import { Delete } from "lucide-react";

const OPS = ["÷", "×", "−", "+"];

function compute(a: number, b: number, op: string) {
  switch (op) {
    case "+":
      return a + b;
    case "−":
      return a - b;
    case "×":
      return a * b;
    case "÷":
      return b === 0 ? NaN : a / b;
  }
  return b;
}

const fmt = (n: number) => {
  if (!isFinite(n)) return "Can't divide by 0";
  const r = Math.round(n * 1e10) / 1e10;
  const str = String(r);
  return str.length > 12 ? r.toExponential(5) : str;
};

export function Calculator() {
  const [display, setDisplay] = useState("0");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);
  const [expr, setExpr] = useState("");

  const digit = (d: string) => {
    if (display === "Can't divide by 0") return clear();
    if (fresh) {
      setDisplay(d === "." ? "0." : d);
      setFresh(false);
    } else if (d === "." ? !display.includes(".") : display.replace("-", "").length < 12) {
      setDisplay(display === "0" && d !== "." ? d : display + d);
    }
  };
  const clear = () => {
    setDisplay("0");
    setAcc(null);
    setOp(null);
    setFresh(true);
    setExpr("");
  };
  const operate = (next: string) => {
    const cur = parseFloat(display);
    if (isNaN(cur)) return clear();
    if (acc !== null && op && !fresh) {
      const r = compute(acc, cur, op);
      setAcc(r);
      setDisplay(fmt(r));
      setExpr(`${fmt(r)} ${next}`);
    } else {
      setAcc(cur);
      setExpr(`${fmt(cur)} ${next}`);
    }
    setOp(next);
    setFresh(true);
  };
  const equals = () => {
    if (acc === null || !op) return;
    const cur = parseFloat(display);
    const r = compute(acc, cur, op);
    setExpr(`${fmt(acc)} ${op} ${fmt(cur)} =`);
    setDisplay(fmt(r));
    setAcc(null);
    setOp(null);
    setFresh(true);
  };
  const percent = () => setDisplay(fmt(parseFloat(display) / 100));
  const sign = () => setDisplay(display.startsWith("-") ? display.slice(1) : display === "0" ? display : "-" + display);
  const back = () => {
    if (fresh) return;
    setDisplay(display.length > 1 && display !== "Can't divide by 0" ? display.slice(0, -1) : "0");
  };

  const Btn = ({ label, onClick, kind = "num", active }: { label: React.ReactNode; onClick: () => void; kind?: "num" | "op" | "fn" | "eq"; active?: boolean }) => (
    <button
      onClick={onClick}
      className={`press grid aspect-square place-items-center rounded-full text-[28px] font-light ${
        kind === "eq"
          ? "bg-[var(--accent)] text-white"
          : kind === "op"
            ? active
              ? "bg-white text-[var(--accent)]"
              : "bg-white/20 text-[var(--accent)] brightness-125"
            : kind === "fn"
              ? "glass-soft text-white/90"
              : "glass text-white"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex h-full flex-col px-5 pb-10 pt-12">
      <div className="flex flex-1 flex-col items-end justify-end pb-4">
        <div className="h-6 text-[16px] text-white/55">{expr}</div>
        <div className="max-w-full truncate font-extralight leading-tight" style={{ fontSize: display.length > 9 ? 44 : 68 }}>
          {display}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <Btn label="AC" kind="fn" onClick={clear} />
        <Btn label="±" kind="fn" onClick={sign} />
        <Btn label="%" kind="fn" onClick={percent} />
        <Btn label={OPS[0]} kind="op" active={op === OPS[0] && fresh} onClick={() => operate(OPS[0])} />
        {["7", "8", "9"].map((d) => (
          <Btn key={d} label={d} onClick={() => digit(d)} />
        ))}
        <Btn label={OPS[1]} kind="op" active={op === OPS[1] && fresh} onClick={() => operate(OPS[1])} />
        {["4", "5", "6"].map((d) => (
          <Btn key={d} label={d} onClick={() => digit(d)} />
        ))}
        <Btn label={OPS[2]} kind="op" active={op === OPS[2] && fresh} onClick={() => operate(OPS[2])} />
        {["1", "2", "3"].map((d) => (
          <Btn key={d} label={d} onClick={() => digit(d)} />
        ))}
        <Btn label={OPS[3]} kind="op" active={op === OPS[3] && fresh} onClick={() => operate(OPS[3])} />
        <Btn label="0" onClick={() => digit("0")} />
        <Btn label="." onClick={() => digit(".")} />
        <Btn label={<Delete size={26} />} kind="fn" onClick={back} />
        <Btn label="=" kind="eq" onClick={equals} />
      </div>
    </div>
  );
}
