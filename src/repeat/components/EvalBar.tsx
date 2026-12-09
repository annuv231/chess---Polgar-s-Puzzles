import {
  formatEvalLabel,
  whiteWinPercent,
  type EngineEval,
} from "@repeat/lib/chess/engineEval";

type EvalBarProps = {
  score: EngineEval | null;
  orientation: "white" | "black";
};

export function EvalBar({ score, orientation }: EvalBarProps) {
  const whitePct = whiteWinPercent(score);
  const label = formatEvalLabel(score);
  const whiteAhead =
    score?.type === "mate" ? score.value > 0 : (score?.value ?? 0) >= 0;

  // When oriented as white, white's fill sits at the bottom.
  // When oriented as black, black's fill sits at the bottom (white at the top).
  const whiteOnTop = orientation === "black";
  const topPct = whiteOnTop ? whitePct : 100 - whitePct;
  const labelOnTop = whiteOnTop ? whiteAhead : !whiteAhead;

  return (
    <div
      className="relative flex w-6 shrink-0 flex-col self-stretch overflow-hidden rounded-[3px] border border-[#38444d] bg-[#192734] select-none"
      aria-label={`Engine evaluation ${label}`}
      title={
        score
          ? `Stockfish depth ${score.depth}: ${label}`
          : "Evaluating position…"
      }
    >
      <div
        className={`w-full transition-[flex-grow] duration-300 ease-out ${
          whiteOnTop ? "bg-zinc-100" : "bg-zinc-800"
        }`}
        style={{ flexGrow: topPct, flexBasis: 0 }}
      />
      <div
        className={`w-full transition-[flex-grow] duration-300 ease-out ${
          whiteOnTop ? "bg-zinc-800" : "bg-zinc-100"
        }`}
        style={{ flexGrow: 100 - topPct, flexBasis: 0 }}
      />

      <span
        className={`pointer-events-none absolute inset-x-0 text-center text-[10px] font-bold leading-none tabular-nums ${
          labelOnTop ? "top-1.5" : "bottom-1.5"
        } ${
          (labelOnTop && whiteOnTop) || (!labelOnTop && !whiteOnTop)
            ? "text-zinc-900"
            : "text-zinc-100"
        }`}
      >
        {label}
      </span>
    </div>
  );
}
