'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  parseMoonReaderBackup,
  MoonReaderBook,
  formatReadingTime,
  extractBookTitle,
} from '@/lib/moonreader/parser'
import { importMoonReaderBooks } from '@/app/(frontend)/actions/books'
import { Upload, Loader2, CheckCircle2, Circle } from 'lucide-react'

interface BookWithStats extends MoonReaderBook {
  usedTime?: number
  readWords?: number
  selected: boolean
}

export function ImportMoonReaderDialog() {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [books, setBooks] = useState<BookWithStats[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const processFile = async (file: File) => {
    setIsLoading(true)
    setError(null)

    try {
      const data = await parseMoonReaderBackup(file)

      // Merge books with their statistics
      const booksWithStats: BookWithStats[] = data.books.map((book) => {
        const stats = data.statistics.find((s) => s.filename === book.filename)
        return {
          ...book,
          usedTime: stats?.usedTime,
          readWords: stats?.readWords,
          selected: true, // Select all by default
        }
      })

      setBooks(booksWithStats)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse file')
      console.error('Error parsing Moon+ Reader backup:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    await processFile(file)
  }

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)

    const file = event.dataTransfer.files?.[0]
    if (file && file.name.endsWith('.mrpro')) {
      await processFile(file)
    } else {
      setError('Please upload a .mrpro file')
    }
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
  }

  const toggleBook = (index: number) => {
    setBooks((prev) =>
      prev.map((book, i) => (i === index ? { ...book, selected: !book.selected } : book)),
    )
  }

  const toggleAll = () => {
    const allSelected = books.every((b) => b.selected)
    setBooks((prev) => prev.map((book) => ({ ...book, selected: !allSelected })))
  }

  const handleImport = async () => {
    setIsImporting(true)
    setError(null)

    try {
      const selectedBooks = books.filter((b) => b.selected)

      // Convert to the format expected by the server action
      const booksToImport = selectedBooks.map((book) => ({
        filename: book.filename || 'Unknown Book',
        author: book.author,
        usedTime: book.usedTime,
        readWords: book.readWords,
      }))

      const result = await importMoonReaderBooks(booksToImport)

      if (result.success) {
        // Close dialog and reset state
        setOpen(false)
        setBooks([])

        // Reload the page to show imported books
        window.location.reload()
      } else {
        setError(
          result.errors?.join(', ') ||
            `Failed to import books. Imported: ${result.imported}, Failed: ${result.failed}`,
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import books')
    } finally {
      setIsImporting(false)
    }
  }

  const selectedCount = books.filter((b) => b.selected).length

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="mr-2 h-4 w-4" />
          Import Moon+ Reader Backup
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Moon+ Reader Backup</DialogTitle>
          <DialogDescription>
            Upload your .mrpro backup file to import your books and reading progress
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto">
          {books.length === 0 ? (
            <div className="space-y-4">
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
              >
                <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <span className="text-sm font-medium text-primary">Click to upload</span>
                  <span className="text-sm text-gray-500"> or drag and drop</span>
                  <p className="text-xs text-gray-500 mt-1">Moon+ Reader backup file (.mrpro)</p>
                  <input
                    id="file-upload"
                    name="file-upload"
                    type="file"
                    accept=".mrpro"
                    className="sr-only"
                    onChange={handleFileUpload}
                    disabled={isLoading}
                  />
                </label>
              </div>

              {isLoading && (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                  <span className="ml-2 text-sm text-gray-500">Parsing backup file...</span>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
                  <p className="text-sm font-medium">Error</p>
                  <p className="text-sm">{error}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Button type="button" variant="outline" size="sm" onClick={toggleAll}>
                  {books.every((b) => b.selected) ? 'Deselect All' : 'Select All'}
                </Button>
                <p className="text-sm text-gray-500">
                  {selectedCount} of {books.length} book{books.length !== 1 ? 's' : ''} selected
                </p>
              </div>

              <div className="space-y-2 max-h-100 overflow-y-auto">
                {books.map((book, index) => (
                  <div
                    key={book._id || index}
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      book.selected
                        ? 'border-primary shadow-sm bg-primary/50'
                        : 'border-gray-300 hover:border-gray-400 hover:shadow-sm'
                    }`}
                    onClick={() => toggleBook(index)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 mt-1">
                        {book.selected ? (
                          <CheckCircle2 className="h-5 w-5 text-secondary" />
                        ) : (
                          <Circle className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4
                          className={`text-sm font-semibold truncate ${
                            book.selected ? 'text-secondary' : 'text-gray-400'
                          }`}
                        >
                          {extractBookTitle(book.filename)}
                        </h4>
                        {book.author && (
                          <p
                            className={`text-sm mt-0.5 ${
                              book.selected ? 'text-gray-700' : 'text-gray-600'
                            }`}
                          >
                            {book.author}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {books.length > 0 && (
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setBooks([])
                setError(null)
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleImport} disabled={selectedCount === 0 || isImporting}>
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                `Import ${selectedCount} Book${selectedCount !== 1 ? 's' : ''}`
              )}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
