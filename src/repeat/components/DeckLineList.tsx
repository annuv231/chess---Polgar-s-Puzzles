import { useState } from "react";
import { Link } from "react-router-dom";
import type { Deck, Line } from "@repeat/types/deck";
import {
  getLineCompletion,
  loadProgress,
  useIsClient,
  type ProgressStore,
} from "@repeat/lib/srs/progress";

function LineRow({
  deckSlug,
  deckId,
  line,
  fallbackNumber,
  showPgn,
  store,
}: {
  deckSlug: string;
  deckId: string;
  line: Line;
  fallbackNumber: number;
  showPgn: boolean;
  store: ProgressStore;
}) {
  const completion = getLineCompletion(store, deckId, line.id);
  const complete = completion.practice && completion.train;
  const displayNumber = line.lineNumber ?? fallbackNumber;

  return (
    <li className="rounded-xl border border-stone-200 p-4 dark:border-stone-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="mt-0.5 w-6 shrink-0 text-sm font-semibold tabular-nums text-stone-400">
            {displayNumber}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="flex flex-wrap items-center gap-2 font-medium">
              <span>{line.name}</span>
              {complete && (
                <span className="text-sm font-semibold text-green-600">
                  Complete
                </span>
              )}
            </h2>
            {showPgn && line.pgn && (
              <p className="mt-1.5 font-mono text-xs leading-5 text-stone-500 dark:text-stone-400">
                {line.pgn}
              </p>
            )}
            <p className="mt-1 text-sm text-stone-500">
              {line.steps.length}{" "}
              {line.steps.length === 1 ? "training move" : "training moves"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-1.5"
            aria-label={`Practice ${completion.practice ? "done" : "not done"}, Train ${completion.train ? "done" : "not done"}`}
          >
            <span
              title={
                completion.practice
                  ? "Practice complete"
                  : "Practice incomplete"
              }
              className={`h-2.5 w-2.5 rounded-full ${
                completion.practice
                  ? "bg-amber-500"
                  : "bg-stone-200 dark:bg-stone-700"
              }`}
            />
            <span
              title={completion.train ? "Train complete" : "Train incomplete"}
              className={`h-2.5 w-2.5 rounded-full ${
                completion.train
                  ? "bg-green-500"
                  : "bg-stone-200 dark:bg-stone-700"
              }`}
            />
          </div>
          <div className="flex gap-2">
            <Link
              to={`/repeat/study/${deckSlug}?mode=practice&line=${line.id}`}
              className="rounded-lg border border-amber-300 px-3 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-950"
            >
              Learn
            </Link>
            <Link
              to={`/repeat/study/${deckSlug}?mode=train&line=${line.id}`}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-amber-500 dark:text-stone-900"
            >
              Train
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}

function SectionDivider({ label }: { label: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="text-sm font-medium text-stone-500 dark:text-stone-400">
        {label}
      </span>
      <div className="h-px flex-1 bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}

export function DeckLineList({ deck }: { deck: Deck }) {
  const isClient = useIsClient();
  const store = isClient
    ? loadProgress()
    : { version: 1 as const, byStepId: {}, deckEnrollment: {} };
  const hasPgns = deck.lines.some((line) => Boolean(line.pgn));
  const [showPgns, setShowPgns] = useState(hasPgns);

  const hasSections = deck.lines.some((line) => line.section === "beyond");
  const essentials = hasSections
    ? deck.lines.filter((line) => line.section !== "beyond")
    : deck.lines;
  const beyond = hasSections
    ? deck.lines.filter((line) => line.section === "beyond")
    : [];

  return (
    <div className="mt-8">
      {hasPgns && (
        <div className="mb-4 flex items-center justify-end">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-stone-600 select-none dark:text-stone-300">
            <input
              type="checkbox"
              checked={showPgns}
              onChange={(e) => setShowPgns(e.target.checked)}
              className="h-4 w-4 rounded accent-amber-500"
            />
            Show PGNs
          </label>
        </div>
      )}

      {hasSections && (
        <SectionDivider label="Essentials — learning these first" />
      )}

      <ul className="space-y-4">
        {essentials.map((line, index) => (
          <LineRow
            key={line.id}
            deckSlug={deck.slug}
            deckId={deck.id}
            line={line}
            fallbackNumber={index + 1}
            showPgn={showPgns}
            store={store}
          />
        ))}
      </ul>

      {beyond.length > 0 && (
        <div className="mt-8">
          <SectionDivider
            label={`Beyond Essentials · ${beyond.length} ${beyond.length === 1 ? "more line" : "more lines"}`}
          />
          <ul className="space-y-4">
            {beyond.map((line, index) => (
              <LineRow
                key={line.id}
                deckSlug={deck.slug}
                deckId={deck.id}
                line={line}
                fallbackNumber={essentials.length + index + 1}
                showPgn={showPgns}
                store={store}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
