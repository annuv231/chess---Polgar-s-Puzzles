import { Link, Navigate, useParams } from 'react-router-dom'
import { DeckDetailActions } from '@repeat/components/DeckDetailActions'
import { DeckLineList } from '@repeat/components/DeckLineList'
import { getDeckBySlug } from '@repeat/decks'

export function RepeatDeckPage() {
  const { slug = '' } = useParams()
  const deck = getDeckBySlug(slug)
  if (!deck) return <Navigate to="/repeat" replace />

  const side = deck.color === 'w' ? 'White' : 'Black'
  const sideBadgeClass =
    deck.color === 'w'
      ? 'border border-[#cfd9de] bg-white text-black'
      : 'border border-[#38444d] bg-black text-white'

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/repeat"
        className="text-sm text-[#8899a6] no-underline hover:text-[#1d9bf0]"
      >
        ← All decks
      </Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            {deck.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-[3px] border border-[#38444d] bg-[#22303c] px-2.5 py-0.5 text-xs font-medium capitalize text-[#8899a6]"
              >
                {tag}
              </span>
            ))}
            <span
              className={`rounded-[3px] px-2.5 py-0.5 text-xs font-semibold ${sideBadgeClass}`}
            >
              Train as {side}
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#f7f9f9]">
            {deck.name}
          </h1>
          <p className="mt-3 text-[#8899a6]">
            {deck.lines.length} {deck.lines.length === 1 ? 'line' : 'lines'}
          </p>
          <DeckLineList deck={deck} />
        </div>
        <DeckDetailActions deck={deck} />
      </div>
    </div>
  )
}
