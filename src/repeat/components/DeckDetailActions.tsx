import { Link } from "react-router-dom";
import { useState } from "react";
import type { Deck } from "@repeat/types/deck";
import type { ProgressStore } from "@repeat/lib/srs/progress";
import {
  deckStats,
  enrollDeck,
  loadProgress,
  saveProgress,
  useIsClient,
} from "@repeat/lib/srs/progress";

type DeckDetailActionsProps = {
  deck: Deck;
};

function syncedProgress(deck: Deck) {
  let store = loadProgress();
  if (!store.deckEnrollment[deck.id]) return store;
  const before = Object.keys(store.byStepId).length;
  store = enrollDeck(store, deck);
  if (Object.keys(store.byStepId).length !== before) saveProgress(store);
  return store;
}

const EMPTY_PROGRESS: ProgressStore = {
  version: 1,
  byStepId: {},
  deckEnrollment: {},
};

export function DeckDetailActions({ deck }: DeckDetailActionsProps) {
  const isClient = useIsClient();
  const [override, setOverride] = useState<ReturnType<typeof loadProgress> | null>(
    null,
  );
  const store =
    override ??
    (isClient ? syncedProgress(deck) : EMPTY_PROGRESS);
  const stats = deckStats(deck, store);

  const startDeck = () => {
    const s = enrollDeck(loadProgress(), deck);
    saveProgress(s);
    setOverride(s);
  };

  const enrolled = store.deckEnrollment[deck.id];
  const practiceHref = `/repeat/study/${deck.slug}?mode=practice`;
  const trainHref = `/repeat/study/${deck.slug}?mode=train`;
  const pct = stats.total
    ? Math.round((stats.learned / stats.total) * 100)
    : 0;

  return (
    <div className="self-start rounded-[4px] border border-[#38444d] bg-[#192734] p-6">
      <div className="mb-6 grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-2xl font-semibold text-[#1d9bf0]">{stats.due}</p>
          <p className="text-xs text-[#8899a6]">Due</p>
        </div>
        <div>
          <p className="text-2xl font-semibold text-[#f7f9f9]">{stats.new}</p>
          <p className="text-xs text-[#8899a6]">New</p>
        </div>
        <div>
          <p className="text-2xl font-semibold text-[#f7f9f9]">{pct}%</p>
          <p className="text-xs text-[#8899a6]">Learned</p>
        </div>
      </div>

      {!enrolled && (
        <button
          type="button"
          onClick={startDeck}
          className="mb-3 w-full rounded-[4px] border border-[#38444d] bg-[#22303c] py-3 text-sm font-medium text-[#f7f9f9] hover:border-[#1d9bf0]"
        >
          Add to my decks
        </button>
      )}
      <Link
        to={practiceHref}
        className="mb-2 flex w-full items-center justify-center rounded-[4px] border border-[#38444d] bg-[#22303c] py-3 text-sm font-medium text-[#f7f9f9] hover:border-[#1d9bf0] hover:text-[#1d9bf0]"
      >
        Learn
      </Link>
      <Link
        to={trainHref}
        className="flex w-full items-center justify-center rounded-[4px] bg-[#1d9bf0] py-3 text-sm font-medium text-white hover:bg-[#1a8cd8]"
      >
        Train
      </Link>
      <p className="mt-3 text-center text-xs leading-5 text-[#8899a6]">
        Learn shows the move and its purpose. Train hides both until you use a hint.
      </p>
    </div>
  );
}
