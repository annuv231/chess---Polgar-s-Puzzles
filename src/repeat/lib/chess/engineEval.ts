import { useEffect, useState } from "react";

export type EngineEval =
  | { type: "cp"; value: number; depth: number }
  | { type: "mate"; value: number; depth: number };

const evalCache = new Map<string, EngineEval>();

function parseInfoScore(line: string, turn: "w" | "b"): EngineEval | null {
  if (!line.startsWith("info ") || !line.includes(" score ")) return null;
  if (line.includes(" lowerbound") || line.includes(" upperbound")) return null;

  const depthMatch = line.match(/\bdepth (\d+)/);
  const cpMatch = line.match(/\bscore cp (-?\d+)/);
  const mateMatch = line.match(/\bscore mate (-?\d+)/);
  const depth = depthMatch ? Number(depthMatch[1]) : 0;
  const sign = turn === "b" ? -1 : 1;

  if (mateMatch) {
    return { type: "mate", value: Number(mateMatch[1]) * sign, depth };
  }
  if (cpMatch) {
    return { type: "cp", value: Number(cpMatch[1]) * sign, depth };
  }
  return null;
}

class StockfishEvaluator {
  private worker: Worker | null = null;
  private ready = false;
  private searching = false;
  private flushing = false;
  private currentFen: string | null = null;
  private desiredFen: string | null = null;
  private onUpdate: ((fen: string, score: EngineEval) => void) | null = null;

  private ensureWorker() {
    if (this.worker || typeof Worker === "undefined") return;
    const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
    worker.onmessage = (event: MessageEvent<string>) => {
      this.handleLine(String(event.data));
    };
    worker.postMessage("uci");
    this.worker = worker;
  }

  private handleLine(line: string) {
    if (line === "uciok") {
      this.worker?.postMessage("isready");
      return;
    }

    if (line === "readyok") {
      this.ready = true;
      this.flushing = false;
      this.startDesiredSearch();
      return;
    }

    if (line.startsWith("bestmove")) {
      this.searching = false;
      if (this.desiredFen && this.desiredFen !== this.currentFen) {
        this.startDesiredSearch();
      }
      return;
    }

    if (!this.flushing && this.currentFen) {
      const turn = this.currentFen.split(" ")[1] === "b" ? "b" : "w";
      const parsed = parseInfoScore(line, turn);
      if (parsed) {
        evalCache.set(this.currentFen, parsed);
        this.onUpdate?.(this.currentFen, parsed);
      }
    }
  }

  private startDesiredSearch() {
    if (!this.worker || !this.ready || !this.desiredFen) return;
    if (this.searching || this.flushing) return;
    const fen = this.desiredFen;
    this.currentFen = fen;
    this.searching = true;
    this.worker.postMessage(`position fen ${fen}`);
    this.worker.postMessage("go depth 14");
  }

  evaluate(fen: string, listener: (fen: string, score: EngineEval) => void) {
    this.onUpdate = listener;
    this.desiredFen = fen;
    if (!fen) return;

    const cached = evalCache.get(fen);
    if (cached) {
      listener(fen, cached);
      if (cached.depth >= 14) return;
    }

    this.ensureWorker();
    if (!this.worker) return;

    if (!this.ready) return;

    if (this.searching) {
      if (this.currentFen !== fen && !this.flushing) {
        this.flushing = true;
        this.worker.postMessage("stop");
        this.worker.postMessage("isready");
      }
      return;
    }

    this.startDesiredSearch();
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.searching = false;
    this.flushing = false;
    this.currentFen = null;
    this.desiredFen = null;
    this.onUpdate = null;
  }
}

let sharedEvaluator: StockfishEvaluator | null = null;
let subscriberCount = 0;
let disposeTimer: number | null = null;

function acquireEvaluator(): StockfishEvaluator {
  if (disposeTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(disposeTimer);
    disposeTimer = null;
  }
  subscriberCount++;
  if (!sharedEvaluator) {
    sharedEvaluator = new StockfishEvaluator();
  }
  return sharedEvaluator;
}

function releaseEvaluator() {
  subscriberCount = Math.max(0, subscriberCount - 1);
  if (subscriberCount === 0 && typeof window !== "undefined") {
    disposeTimer = window.setTimeout(() => {
      if (subscriberCount === 0) {
        sharedEvaluator?.dispose();
        sharedEvaluator = null;
      }
      disposeTimer = null;
    }, 5000);
  }
}

export function useEngineEval(fen: string): EngineEval | null {
  const [state, setState] = useState<{ fen: string; score: EngineEval } | null>(
    () => {
      const cached = fen ? evalCache.get(fen) : undefined;
      return cached ? { fen, score: cached } : null;
    },
  );

  useEffect(() => {
    if (!fen) return;
    let active = true;
    const evaluator = acquireEvaluator();
    evaluator.evaluate(fen, (evaluatedFen, score) => {
      if (active) {
        setState({ fen: evaluatedFen, score });
      }
    });
    return () => {
      active = false;
      releaseEvaluator();
    };
  }, [fen]);

  if (!fen) return null;
  if (state?.fen === fen) return state.score;
  return evalCache.get(fen) ?? null;
}

export function whiteWinPercent(score: EngineEval | null): number {
  if (!score) return 50;
  if (score.type === "mate") {
    return score.value > 0 ? 100 : 0;
  }
  const win = 50 + 50 * (2 / (1 + Math.exp(-0.004 * score.value)) - 1);
  return Math.max(4, Math.min(96, win));
}

export function formatEvalLabel(score: EngineEval | null): string {
  if (!score) return "0.0";
  if (score.type === "mate") {
    return `${score.value > 0 ? "" : "-"}M${Math.abs(score.value)}`;
  }
  const pawns = score.value / 100;
  if (Math.abs(pawns) < 0.05) return "0.0";
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(1)}`;
}
