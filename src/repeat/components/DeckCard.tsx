import { Link } from "react-router-dom";
import type { Deck } from "@repeat/types/deck";
import type { DeckStats } from "@repeat/lib/srs/progress";

type DeckCardProps = {
  deck: Deck;
  stats: DeckStats;
  completedLines: number;
};

export function DeckCard({ deck, stats, completedLines }: DeckCardProps) {
  const side = deck.color === "w" ? "White" : "Black";
  const allLinesDone =
    deck.lines.length > 0 && completedLines === deck.lines.length;
  const dueLabel = allLinesDone
    ? "Complete"
    : completedLines > 0
      ? `${completedLines} ${completedLines === 1 ? "line" : "lines"} complete`
      : stats.due > 0
        ? `${stats.due} due`
        : stats.new > 0
          ? `${stats.new} new`
          : "Caught up";

  const sideBadgeClass =
    deck.color === "w"
      ? "border border-[#cfd9de] bg-white text-black"
      : "border border-[#38444d] bg-black text-white";

  return (
    <Link
      to={`/repeat/decks/${deck.slug}`}
      className="flex flex-col rounded-[4px] border border-[#38444d] bg-[#192734] p-5 transition hover:border-[#1d9bf0] hover:bg-[#1e2d3c]"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {deck.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-[3px] border border-[#38444d] bg-[#22303c] px-2 py-0.5 text-xs font-medium capitalize text-[#8899a6]"
          >
            {tag}
          </span>
        ))}
        <span
          className={`rounded-[3px] px-2 py-0.5 text-xs font-semibold ${sideBadgeClass}`}
        >
          {side}
        </span>
      </div>
      <h2 className="text-lg font-semibold text-[#f7f9f9]">
        {deck.name}
      </h2>
      <p className="mt-1 text-sm text-[#8899a6]">
        {deck.lines.length} {deck.lines.length === 1 ? "line" : "lines"}
        {" · "}
        <span className={completedLines > 0 ? "font-medium text-[#00ba7c]" : ""}>
          {dueLabel}
        </span>
      </p>
      <div className="mt-4 h-1.5 overflow-hidden rounded-[2px] bg-[#22303c]">
        <div
          className={`h-full transition-all ${allLinesDone ? "bg-[#00ba7c]" : "bg-[#1d9bf0]"}`}
          style={{
            width: `${stats.total ? Math.round((stats.learned / stats.total) * 100) : 0}%`,
          }}
        />
      </div>
    </Link>
  );
}
