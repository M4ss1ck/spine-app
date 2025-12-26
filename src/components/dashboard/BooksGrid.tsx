'use client'

import { BookCard } from '@/components/BookCard'
import { SeriesCard } from '@/components/SeriesCard'
import type { ReadProgress, Book, Media, Series } from '@/payload-types'

type ProgressWithBook = ReadProgress & {
  book: Book & { cover?: Media | number | null; series?: Series | number | null }
}

interface BooksGridProps {
  progress: ProgressWithBook[]
  onUpdate: () => void
}

export function BooksGrid({ progress, onUpdate }: BooksGridProps) {
  // Group books by series for display
  const groupBooksBySeries = (progressList: ProgressWithBook[]) => {
    const seriesMap = new Map<
      string,
      {
        series: Series
        books: ProgressWithBook[]
      }
    >()
    const standaloneBooks: ProgressWithBook[] = []

    progressList.forEach((p) => {
      const book = p.book as Book & { series?: Series | number | null }
      const series = book.series && typeof book.series === 'object' ? book.series : null

      if (series && series.id) {
        const seriesId = String(series.id)
        const existing = seriesMap.get(seriesId)
        if (existing) {
          existing.books.push(p)
        } else {
          seriesMap.set(seriesId, {
            series,
            books: [p],
          })
        }
      } else {
        standaloneBooks.push(p)
      }
    })

    return { seriesMap, standaloneBooks }
  }

  const { seriesMap, standaloneBooks } = groupBooksBySeries(progress)

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {/* Render series cards first */}
      {Array.from(seriesMap.values()).map(({ series, books }) => (
        <SeriesCard key={series.id} series={series} books={books} onUpdate={onUpdate} />
      ))}
      {/* Render standalone books */}
      {standaloneBooks.map((p) => (
        <BookCard key={p.id} progress={p} onUpdate={onUpdate} />
      ))}
    </div>
  )
}
