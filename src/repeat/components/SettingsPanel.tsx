import { useState } from "react";
import type { Deck } from "@repeat/types/deck";
import {
  loadProgress,
  resetDeckProgress,
  saveProgress,
} from "@repeat/lib/srs/progress";

type SettingsPanelProps = {
  decks: Deck[];
};

export function SettingsPanel({ decks }: SettingsPanelProps) {
  const [message, setMessage] = useState("");

  const resetDeck = (deck: Deck) => {
    if (
      !confirm(
        `Reset all progress for "${deck.name}"? This cannot be undone.`,
      )
    ) {
      return;
    }
    let store = loadProgress();
    store = resetDeckProgress(store, deck);
    saveProgress(store);
    setMessage(`Reset progress for ${deck.name}.`);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[4px] border border-[#38444d] bg-[#192734] p-6">
        <h2 className="text-lg font-semibold text-[#f7f9f9]">Reset progress</h2>
        <p className="mt-1 text-sm text-[#8899a6]">
          Remove spaced repetition data for a deck. Deck content is unchanged.
        </p>
        <ul className="mt-4 space-y-2">
          {decks.map((deck) => (
            <li
              key={deck.id}
              className="flex items-center justify-between gap-4 rounded-[4px] border border-[#38444d] bg-[#15202b] px-4 py-3"
            >
              <span className="text-sm font-medium text-[#f7f9f9]">
                {deck.name}
              </span>
              <button
                type="button"
                onClick={() => resetDeck(deck)}
                className="text-sm font-medium text-red-400 hover:text-red-300"
              >
                Reset
              </button>
            </li>
          ))}
        </ul>
      </section>

      {message && (
        <p className="text-sm text-[#00ba7c]">{message}</p>
      )}
    </div>
  );
}
