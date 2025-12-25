'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Library } from 'lucide-react'
import { BookCard } from '@/components/BookCard'
import { SeriesCard } from '@/components/SeriesCard'
import { SearchBookDialog } from '@/components/SearchBookDialog'
import { UserMenu } from '@/components/UserMenu'
import { useAuth } from '@/components/AuthProvider'
import { getUserReadingProgress } from '@/app/(frontend)/actions/books'
import type { ReadProgress, Book, Media, Series } from '@/payload-types'

type ProgressWithBook = ReadProgress & {
  book: Book & { cover?: Media | number | null; series?: Series | number | null }
}

export default function Dashboard() {
  const [progress, setProgress] = useState<ProgressWithBook[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth()

  const loadProgress = useCallback(async () => {
    const result = await getUserReadingProgress()
    if (result.success) {
      setProgress(result.data as ProgressWithBook[])
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      loadProgress()
    } else if (!isAuthLoading) {
      setIsLoading(false)
    }
  }, [loadProgress, isAuthenticated, isAuthLoading])

  // Group books by status and series
  const groupBooksByStatusAndSeries = (progressList: ProgressWithBook[]) => {
    const grouped: {
      [status: string]: {
        series: Map<
          string,
          {
            series: Series
            books: ProgressWithBook[]
          }
        >
        standaloneBooks: ProgressWithBook[]
      }
    } = {}

    progressList.forEach((p) => {
      const status = p.status
      if (!grouped[status]) {
        grouped[status] = {
          series: new Map(),
          standaloneBooks: [],
        }
      }

      const book = p.book as Book & { series?: Series | number | null }
      const series = book.series && typeof book.series === 'object' ? book.series : null

      if (series && series.id) {
        const seriesId = String(series.id)
        const existing = grouped[status].series.get(seriesId)
        if (existing) {
          existing.books.push(p)
        } else {
          grouped[status].series.set(seriesId, {
            series,
            books: [p],
          })
        }
      } else {
        grouped[status].standaloneBooks.push(p)
      }
    })

    return grouped
  }

  const groupedBooks = groupBooksByStatusAndSeries(progress)

  const hasBooks = (status: string) => {
    const group = groupedBooks[status]
    if (!group) return false
    return group.series.size > 0 || group.standaloneBooks.length > 0
  }

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="container mx-auto px-4 py-4 max-w-7xl">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <Library className="w-8 h-8 text-primary" />
              <h1 className="text-2xl font-bold">Spine</h1>
            </Link>
            <div className="flex items-center gap-4">
              {isAuthenticated && <SearchBookDialog onBookAdded={loadProgress} />}
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {isLoading || isAuthLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-pulse text-muted-foreground">Loading your library...</div>
          </div>
        ) : !isAuthenticated ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Library className="w-16 h-16 text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Welcome to Spine</h2>
            <p className="text-muted-foreground mb-6">
              Login to start tracking your reading progress
            </p>
          </div>
        ) : progress.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Library className="w-16 h-16 text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Your library is empty</h2>
            <p className="text-muted-foreground mb-6">
              Start tracking your reading by adding your first book
            </p>
            <SearchBookDialog onBookAdded={loadProgress} />
          </div>
        ) : (
          <div className="space-y-10">
            {/* Currently Reading */}
            {hasBooks('reading') && (
              <section>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  Currently Reading
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {Array.from(groupedBooks.reading.series.values()).map(({ series, books }) => (
                    <SeriesCard
                      key={series.id}
                      series={series}
                      books={books}
                      onUpdate={loadProgress}
                    />
                  ))}
                  {groupedBooks.reading.standaloneBooks.map((p) => (
                    <BookCard key={p.id} progress={p} onUpdate={loadProgress} />
                  ))}
                </div>
              </section>
            )}

            {/* To Be Read */}
            {hasBooks('tbr') && (
              <section>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                  To Be Read
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {Array.from(groupedBooks.tbr.series.values()).map(({ series, books }) => (
                    <SeriesCard
                      key={series.id}
                      series={series}
                      books={books}
                      onUpdate={loadProgress}
                    />
                  ))}
                  {groupedBooks.tbr.standaloneBooks.map((p) => (
                    <BookCard key={p.id} progress={p} onUpdate={loadProgress} />
                  ))}
                </div>
              </section>
            )}

            {/* Completed */}
            {(hasBooks('completed') || hasBooks('dnf')) && (
              <section>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  Completed
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {groupedBooks.completed &&
                    Array.from(groupedBooks.completed.series.values()).map(({ series, books }) => (
                      <SeriesCard
                        key={series.id}
                        series={series}
                        books={books}
                        onUpdate={loadProgress}
                      />
                    ))}
                  {groupedBooks.completed?.standaloneBooks.map((p) => (
                    <BookCard key={p.id} progress={p} onUpdate={loadProgress} />
                  ))}
                  {groupedBooks.dnf &&
                    Array.from(groupedBooks.dnf.series.values()).map(({ series, books }) => (
                      <SeriesCard
                        key={series.id}
                        series={series}
                        books={books}
                        onUpdate={loadProgress}
                      />
                    ))}
                  {groupedBooks.dnf?.standaloneBooks.map((p) => (
                    <BookCard key={p.id} progress={p} onUpdate={loadProgress} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
