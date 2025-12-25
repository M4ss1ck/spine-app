'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import { Loader2, BookOpen } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { saveBook } from '@/app/(frontend)/actions/books'
import type { BookSearchResult } from '@/lib/google-books'

interface BookPreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  book: BookSearchResult
  onBookAdded: () => void
}

export function BookPreviewDialog({
  open,
  onOpenChange,
  book,
  onBookAdded,
}: BookPreviewDialogProps) {
  const [isSaving, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Editable fields
  const [title, setTitle] = useState(book.title)
  const [authors, setAuthors] = useState(book.authors.join(', '))
  const [description, setDescription] = useState(book.description || '')
  const [pageCount, setPageCount] = useState(book.pageCount?.toString() || '')
  const [coverUrl, setCoverUrl] = useState(book.highResImageUrl || book.thumbnailUrl || '')

  // Series & Status
  const [seriesName, setSeriesName] = useState('')
  const [volumeNumber, setVolumeNumber] = useState('')
  const [status, setStatus] = useState<'tbr' | 'reading' | 'completed' | 'dnf'>('tbr')

  const handleSave = () => {
    setError(null)
    startTransition(async () => {
      try {
        const result = await saveBook({
          googleBooksId: book.googleBooksId,
          title,
          authors: authors
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean),
          description,
          pageCount: parseInt(pageCount, 10) || 0,
          coverUrl,
          isbn: book.isbn,
          status,
          seriesName: seriesName.trim() || undefined,
          volumeNumber: volumeNumber ? parseInt(volumeNumber, 10) : undefined,
        })

        if (result.success) {
          onOpenChange(false)
          onBookAdded()
        } else {
          setError(result.error || 'Failed to save book')
        }
      } catch (err) {
        setError('Failed to save book. Please try again.')
        console.error(err)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Book to Library</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 mt-4">
          {/* Cover Preview */}
          <div className="space-y-4">
            <div className="aspect-[2/3] bg-muted rounded relative overflow-hidden border">
              {coverUrl ? (
                <Image src={coverUrl} alt="Book cover" fill className="object-cover" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <BookOpen className="w-12 h-12 text-muted-foreground/50" />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="coverUrl" className="text-xs">
                Cover Image URL
              </Label>
              <Input
                id="coverUrl"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="authors">Authors (comma separated)</Label>
              <Input id="authors" value={authors} onChange={(e) => setAuthors(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="status">Status</Label>
                <Select value={status} onValueChange={(v: any) => setStatus(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tbr">To Be Read</SelectItem>
                    <SelectItem value="reading">Reading</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="dnf">Did Not Finish</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pageCount">Page Count</Label>
                <Input
                  id="pageCount"
                  type="number"
                  value={pageCount}
                  onChange={(e) => setPageCount(e.target.value)}
                />
              </div>
            </div>

            <div className="p-4 bg-muted/50 rounded-lg space-y-4">
              <h4 className="font-medium text-sm">Series Information</h4>
              <div className="grid grid-cols-[1fr_100px] gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="seriesName">Series Name</Label>
                  <Input
                    id="seriesName"
                    value={seriesName}
                    onChange={(e) => setSeriesName(e.target.value)}
                    placeholder="e.g. Harry Potter"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="volumeNumber">Volume #</Label>
                  <Input
                    id="volumeNumber"
                    type="number"
                    value={volumeNumber}
                    onChange={(e) => setVolumeNumber(e.target.value)}
                    placeholder="1"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
        )}

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Book'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
