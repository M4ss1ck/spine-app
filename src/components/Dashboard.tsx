'use client'

import { useEffect, useState, useCallback } from 'react'
import { Library } from 'lucide-react'
import { BookCard } from '@/components/BookCard'
import { SearchBookDialog } from '@/components/SearchBookDialog'
import { getUserReadingProgress } from '@/app/(frontend)/actions/books'
import type { ReadProgress, Book, Media } from '@/payload-types'

type ProgressWithBook = ReadProgress & {
  book: Book & { cover?: Media | number | null }
}

export default function Dashboard() {
  const [progress, setProgress] = useState<ProgressWithBook[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadProgress = useCallback(async () => {
    const result = await getUserReadingProgress()
    if (result.success) {
      setProgress(result.data as ProgressWithBook[])
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    loadProgress()
  }, [loadProgress])

  const readingBooks = progress.filter((p) => p.status === 'reading')
  const tbrBooks = progress.filter((p) => p.status === 'tbr')
  const completedBooks = progress.filter((p) => p.status === 'completed' || p.status === 'dnf')

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Library className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold">Spine</h1>
        </div>
        <SearchBookDialog onBookAdded={loadProgress} />
      </header>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse text-muted-foreground">Loading your library...</div>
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
          {readingBooks.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                Currently Reading
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {readingBooks.map((p) => (
                  <BookCard key={p.id} progress={p} onUpdate={loadProgress} />
                ))}
              </div>
            </section>
          )}

          {/* To Be Read */}
          {tbrBooks.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                To Be Read
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {tbrBooks.map((p) => (
                  <BookCard key={p.id} progress={p} onUpdate={loadProgress} />
                ))}
              </div>
            </section>
          )}

          {/* Completed */}
          {completedBooks.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                Completed
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {completedBooks.map((p) => (
                  <BookCard key={p.id} progress={p} onUpdate={loadProgress} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
