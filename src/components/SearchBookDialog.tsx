'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import { Search, BookPlus, Loader2, ChevronDown, ChevronUp } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { searchBooks, saveBook } from '@/app/(frontend)/actions/books'
import type { BookSearchResult } from '@/lib/google-books'

interface SearchBookDialogProps {
  onBookAdded?: () => void
}

export function SearchBookDialog({ onBookAdded }: SearchBookDialogProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<BookSearchResult[]>([])
  const [isSearching, startSearchTransition] = useTransition()
  const [isSaving, startSaveTransition] = useTransition()
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Series input state
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null)
  const [seriesName, setSeriesName] = useState('')
  const [volumeNumber, setVolumeNumber] = useState('')

  const handleSearch = () => {
    if (!query.trim()) return

    setError(null)
    startSearchTransition(async () => {
      try {
        const books = await searchBooks(query)
        setResults(books)
        setExpandedBookId(null)
        setSeriesName('')
        setVolumeNumber('')
      } catch (err) {
        setError('Failed to search books. Please try again.')
        console.error(err)
      }
    })
  }

  const handleAddBook = (book: BookSearchResult) => {
    setSavingId(book.googleBooksId)
    setError(null)

    startSaveTransition(async () => {
      try {
        const result = await saveBook(book.googleBooksId, {
          status: 'tbr',
          seriesName: seriesName.trim() || undefined,
          volumeNumber: volumeNumber ? parseInt(volumeNumber, 10) : undefined,
        })

        if (result.success) {
          setOpen(false)
          setQuery('')
          setResults([])
          setSeriesName('')
          setVolumeNumber('')
          setExpandedBookId(null)
          onBookAdded?.()
        } else {
          setError(result.error || 'Failed to add book')
        }
      } catch (err) {
        setError('Failed to add book. Please try again.')
        console.error(err)
      } finally {
        setSavingId(null)
      }
    })
  }

  const toggleExpanded = (bookId: string) => {
    if (expandedBookId === bookId) {
      setExpandedBookId(null)
    } else {
      setExpandedBookId(bookId)
      setSeriesName('')
      setVolumeNumber('')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <BookPlus className="w-4 h-4 mr-2" />
          Add Book
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Add a Book</DialogTitle>
        </DialogHeader>

        <div className="flex gap-2">
          <Input
            placeholder="Search by title, author, or ISBN..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <Button onClick={handleSearch} disabled={isSearching}>
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
          </Button>
        </div>

        {error && (
          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
        )}

        <div className="flex-1 overflow-y-auto space-y-3 mt-4">
          {results.length === 0 && !isSearching && (
            <p className="text-center text-muted-foreground py-8">
              Search for a book to get started
            </p>
          )}

          {results.map((book) => (
            <Card key={book.googleBooksId} className="overflow-hidden">
              <CardContent className="p-3">
                <div className="flex gap-4">
                  <div className="w-16 h-24 bg-muted rounded flex-shrink-0 relative">
                    {book.thumbnailUrl ? (
                      <Image
                        src={book.thumbnailUrl}
                        alt={book.title}
                        fill
                        className="object-cover rounded"
                        sizes="64px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookPlus className="w-6 h-6 text-muted-foreground/50" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium line-clamp-1">{book.title}</h4>
                    {book.authors.length > 0 && (
                      <p className="text-sm text-muted-foreground line-clamp-1">
                        {book.authors.join(', ')}
                      </p>
                    )}
                    {book.pageCount && (
                      <p className="text-xs text-muted-foreground mt-1">{book.pageCount} pages</p>
                    )}
                    {book.description && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {book.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleExpanded(book.googleBooksId)}
                      className="text-xs"
                    >
                      {expandedBookId === book.googleBooksId ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </Button>
                    <Button size="sm" onClick={() => handleAddBook(book)} disabled={isSaving}>
                      {savingId === book.googleBooksId ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        'Add'
                      )}
                    </Button>
                  </div>
                </div>

                {/* Series input section */}
                {expandedBookId === book.googleBooksId && (
                  <div className="mt-3 pt-3 border-t border-border space-y-2">
                    <p className="text-xs text-muted-foreground">Series info (optional)</p>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Series name"
                        value={seriesName}
                        onChange={(e) => setSeriesName(e.target.value)}
                        className="flex-1 h-8 text-sm"
                      />
                      <Input
                        placeholder="Vol #"
                        value={volumeNumber}
                        onChange={(e) => setVolumeNumber(e.target.value.replace(/\D/g, ''))}
                        className="w-16 h-8 text-sm"
                        type="number"
                        min="1"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
