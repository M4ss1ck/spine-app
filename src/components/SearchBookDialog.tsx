'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import { Search, BookPlus, Loader2, BookOpen } from 'lucide-react'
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
import { searchBooks } from '@/app/(frontend)/actions/books'
import { BookPreviewDialog } from './BookPreviewDialog'
import type { BookSearchResult } from '@/lib/google-books'

interface SearchBookDialogProps {
  onBookAdded?: () => void
}

export function SearchBookDialog({ onBookAdded }: SearchBookDialogProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<BookSearchResult[]>([])
  const [isSearching, startSearchTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [selectedBook, setSelectedBook] = useState<BookSearchResult | null>(null)

  const handleSearch = () => {
    if (!query.trim()) return

    setError(null)
    startSearchTransition(async () => {
      try {
        const books = await searchBooks(query)
        setResults(books)
      } catch (err) {
        setError('Failed to search books. Please try again.')
        console.error(err)
      }
    })
  }

  const handleBookAdded = () => {
    setOpen(false)
    setQuery('')
    setResults([])
    setSelectedBook(null)
    onBookAdded?.()
  }

  return (
    <>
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
              <Card
                key={book.googleBooksId}
                className="overflow-hidden hover:bg-muted/40 transition-colors"
              >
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

                    <div className="flex flex-col gap-2 flex-shrink-0 justify-center">
                      <Button size="sm" variant="outline" onClick={() => setSelectedBook(book)}>
                        Select
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {selectedBook && (
        <BookPreviewDialog
          open={!!selectedBook}
          onOpenChange={(open) => !open && setSelectedBook(null)}
          book={selectedBook}
          onBookAdded={handleBookAdded}
        />
      )}
    </>
  )
}
