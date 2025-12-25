'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { BookOpen, ChevronRight } from 'lucide-react'
import type { ReadProgress, Book, Media, Series } from '@/payload-types'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BookCard } from './BookCard'
import { SearchBookDialog } from './SearchBookDialog'
import { Button } from './ui/button'

interface SeriesCardProps {
  series: Series & { cover?: Media | number | null }
  books: (ReadProgress & {
    book: Book & { cover?: Media | number | null }
  })[]
  onUpdate?: () => void
}

export function SeriesCard({ series, books, onUpdate }: SeriesCardProps) {
  const [isOpen, setIsOpen] = useState(false)
  const sortedBooks = [...books].sort((a, b) => {
    const volA = (a.book as Book).volumeNumber || 0
    const volB = (b.book as Book).volumeNumber || 0
    return volA - volB
  })

  // Get up to 3 covers for stacking
  const coversToShow = sortedBooks.slice(0, 3)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'reading':
        return 'bg-green-500/20 text-green-400'
      case 'completed':
        return 'bg-blue-500/20 text-blue-400'
      case 'dnf':
        return 'bg-red-500/20 text-red-400'
      default:
        return 'bg-muted text-muted-foreground'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'tbr':
        return 'To Read'
      case 'reading':
        return 'Reading'
      case 'completed':
        return 'Completed'
      case 'dnf':
        return 'DNF'
      default:
        return status
    }
  }

  return (
    <>
      <Card
        className="overflow-hidden group hover:shadow-lg transition-shadow cursor-pointer relative"
        onClick={() => setIsOpen(true)}
      >
        <div className="relative aspect-2/3 bg-muted">
          {/* Stacked covers */}
          <div className="absolute inset-0 flex items-center justify-center p-4">
            {coversToShow.length > 0 ? (
              <div className="relative w-full h-full">
                {coversToShow.map((progress, index) => {
                  const book = progress.book as Book & { cover?: Media | null }
                  const coverUrl =
                    book.cover && typeof book.cover === 'object' ? book.cover.url : null
                  const offset = index * 8
                  const rotation = index * 3 - 3

                  return (
                    <div
                      key={progress.id}
                      className="absolute inset-0 transition-transform group-hover:scale-105"
                      style={{
                        transform: `translateX(${offset}px) translateY(${offset}px) rotate(${rotation}deg)`,
                        zIndex: coversToShow.length - index,
                      }}
                    >
                      <div className="relative w-full h-full bg-card border-2 border-border rounded-lg overflow-hidden shadow-xl">
                        {coverUrl ? (
                          <Image
                            src={coverUrl}
                            alt={book.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-muted">
                            <BookOpen className="w-12 h-12 text-muted-foreground/50" />
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <BookOpen className="w-16 h-16 text-muted-foreground/50" />
              </div>
            )}
          </div>

          {/* Book count badge */}
          <div className="absolute top-2 right-2 px-3 py-1.5 rounded-full text-xs font-semibold z-10 bg-primary text-primary-foreground">
            {books.length} {books.length === 1 ? 'book' : 'books'}
          </div>

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
            <span className="bg-background/90 text-foreground px-4 py-2 rounded-lg text-sm font-medium backdrop-blur-sm flex items-center gap-2">
              View Series <ChevronRight className="w-4 h-4" />
            </span>
          </div>
        </div>

        <CardContent className="p-4">
          <h3 className="font-semibold line-clamp-2 mb-1">{series.name}</h3>
          {series.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">{series.description}</p>
          )}
        </CardContent>
      </Card>

      {/* Series detail dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">{series.name}</DialogTitle>
            {series.description && (
              <p className="text-muted-foreground mt-2">{series.description}</p>
            )}
          </DialogHeader>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Books in Series ({books.length})</h3>
              <SearchBookDialog onBookAdded={onUpdate} />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {sortedBooks.map((progress) => (
                <BookCard key={progress.id} progress={progress} onUpdate={onUpdate} />
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
