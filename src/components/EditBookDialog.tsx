'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import { Loader2, BookOpen, Trash2 } from 'lucide-react'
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
import { updateBook, deleteBook } from '@/app/(frontend)/actions/books'
import type { ReadProgress, Book, Media } from '@/payload-types'
import { useRouter } from 'next/navigation'

interface EditBookDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  progress: ReadProgress & {
    book: Book & {
      cover?: Media | number | null
      series?: any
    }
  }
  onUpdate: () => void
}

export function EditBookDialog({ open, onOpenChange, progress, onUpdate }: EditBookDialogProps) {
  const router = useRouter()
  // Cast book to expected type since Payload types can be tricky with depth
  const book = progress.book as Book & { cover?: Media | null; series?: { name: string } | null }

  const [isSaving, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Fields
  const [title, setTitle] = useState(book.title)
  const [authors, setAuthors] = useState(book.authors?.map((a) => a.name).join(', ') || '')
  const [description, setDescription] = useState(book.description || '')
  const [pageCount, setPageCount] = useState(book.pageCount?.toString() || '')
  const [status, setStatus] = useState<'tbr' | 'reading' | 'completed' | 'dnf'>(progress.status)

  // Need to safely access URL since cover can be number or object
  const initialCoverUrl = book.cover && typeof book.cover === 'object' ? book.cover.url : ''
  const [coverUrl, setCoverUrl] = useState(initialCoverUrl || '')

  // Series
  const initialSeriesName = book.series && typeof book.series === 'object' ? book.series.name : ''
  const [seriesName, setSeriesName] = useState(initialSeriesName || '')
  const [volumeNumber, setVolumeNumber] = useState(book.volumeNumber?.toString() || '')

  const handleSave = () => {
    setError(null)
    startTransition(async () => {
      try {
        const result = await updateBook(book.id, progress.id, {
          title,
          authors: authors
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean),
          description,
          pageCount: parseInt(pageCount, 10) || 0,
          status,
          coverUrl: coverUrl !== initialCoverUrl ? coverUrl : undefined,
          seriesName: seriesName.trim() || undefined,
          volumeNumber: volumeNumber ? parseInt(volumeNumber, 10) : undefined,
        })

        if (result.success) {
          onOpenChange(false)
          onUpdate()
          router.refresh()
        } else {
          setError(result.error || 'Failed to update book')
        }
      } catch (err) {
        setError('Failed to update book')
        console.error(err)
      }
    })
  }

  const handleDelete = () => {
    if (!confirm('Are you sure you want to delete this book from your library?')) return

    startTransition(async () => {
      try {
        const result = await deleteBook(book.id, progress.id)
        if (result.success) {
          onOpenChange(false)
          onUpdate()
          router.refresh()
        } else {
          setError(result.error || 'Failed to delete book')
        }
      } catch (_err) {
        setError('Failed to delete book')
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Book</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 mt-4">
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
              <Label htmlFor="edit-coverUrl" className="text-xs">
                Cover URL
              </Label>
              <Input
                id="edit-coverUrl"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-authors">Authors</Label>
              <Input
                id="edit-authors"
                value={authors}
                onChange={(e) => setAuthors(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-status">Status</Label>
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
                <Label htmlFor="edit-pageCount">Page Count</Label>
                <Input
                  id="edit-pageCount"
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
                  <Label htmlFor="edit-seriesName">Series Name</Label>
                  <Input
                    id="edit-seriesName"
                    value={seriesName}
                    onChange={(e) => setSeriesName(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-volumeNumber">Volume #</Label>
                  <Input
                    id="edit-volumeNumber"
                    type="number"
                    value={volumeNumber}
                    onChange={(e) => setVolumeNumber(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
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

        <DialogFooter className="mt-6 flex justify-between sm:justify-between w-full">
          <Button variant="destructive" onClick={handleDelete} disabled={isSaving} type="button">
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Book
          </Button>
          <div className="flex gap-2">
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
                'Save Changes'
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
