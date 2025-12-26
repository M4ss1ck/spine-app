'use client'

import { useState, useTransition, useRef } from 'react'
import Image from 'next/image'
import { Loader2, BookOpen, Trash2, Upload, Search, Download } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RichTextEditor } from '@/components/RichTextEditor'
import { updateBook, deleteBook, searchBooks } from '@/app/(frontend)/actions/books'
import type { ReadProgress, Book, Media } from '@/payload-types'
import type { BookSearchResult } from '@/lib/google-books'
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

  // Online fetch states
  const [isFetchingOnline, setIsFetchingOnline] = useState(false)
  const [showImagePreview, setShowImagePreview] = useState(false)
  const [previewImages, setPreviewImages] = useState<BookSearchResult[]>([])
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null)

  // File upload
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Check if it's an image
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    // Convert to base64 data URL
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result as string
      setCoverUrl(result)
    }
    reader.readAsDataURL(file)
  }

  const handleFetchOnlineInfo = async () => {
    if (!title || !authors) {
      setError('Please enter title and authors to fetch online information')
      return
    }

    setIsFetchingOnline(true)
    setError(null)

    try {
      const query = `${title} ${authors}`
      const results = await searchBooks(query)

      if (results.length === 0) {
        setError('No results found online')
        setIsFetchingOnline(false)
        return
      }

      // Show preview dialog with first few results
      setPreviewImages(results.slice(0, 5))
      setShowImagePreview(true)
    } catch (err) {
      setError('Failed to fetch online information')
      console.error(err)
    } finally {
      setIsFetchingOnline(false)
    }
  }

  const handleSelectOnlineBook = (result: BookSearchResult) => {
    // Update all fields with online data
    if (result.title) setTitle(result.title)
    if (result.authors && result.authors.length > 0) setAuthors(result.authors.join(', '))
    if (result.description) setDescription(result.description)
    if (result.pageCount) setPageCount(result.pageCount.toString())

    // Use high-res image if available, otherwise thumbnail
    const imageUrl = result.highResImageUrl || result.thumbnailUrl
    if (imageUrl) {
      setSelectedPreviewImage(imageUrl)
    }
  }

  const handleConfirmImageSelection = () => {
    if (selectedPreviewImage) {
      setCoverUrl(selectedPreviewImage)
    }
    setShowImagePreview(false)
    setSelectedPreviewImage(null)
    setPreviewImages([])
  }

  const handleCancelImageSelection = () => {
    setShowImagePreview(false)
    setSelectedPreviewImage(null)
    setPreviewImages([])
  }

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
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Book</DialogTitle>
          </DialogHeader>

          {/* Fetch Online Button */}
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleFetchOnlineInfo}
              disabled={isFetchingOnline || !title || !authors}
            >
              {isFetchingOnline ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Fetching...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 mr-2" />
                  Fetch Info Online
                </>
              )}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-6 mt-4">
            {/* Left Column: Cover */}
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              
              <div 
                className="aspect-2/3 bg-muted rounded relative overflow-hidden border cursor-pointer group hover:border-primary transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                {coverUrl ? (
                  <>
                    <Image src={coverUrl} alt="Book cover" fill className="object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="text-center text-white space-y-2">
                        <Upload className="w-8 h-8 mx-auto" />
                        <p className="text-sm font-medium">Click to change cover</p>
                        <p className="text-xs text-white/80">Upload from device</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center group-hover:bg-muted/80 transition-colors">
                    <div className="text-center space-y-2">
                      <BookOpen className="w-12 h-12 text-muted-foreground/50 mx-auto group-hover:text-primary transition-colors" />
                      <p className="text-sm font-medium text-muted-foreground group-hover:text-primary transition-colors">Click to add cover</p>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-xs text-center text-muted-foreground">
                Click cover to upload or use &quot;Fetch Info Online&quot; button above
              </p>
            </div>

            {/* Right Column: Book Details */}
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
            </div>
          </div>

          {/* Full Width: Description */}
          <div className="grid gap-2 mt-4">
            <Label htmlFor="edit-description">Description</Label>
            <RichTextEditor content={description} onChange={setDescription} />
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

      {/* Image Preview Dialog */}
      <Dialog open={showImagePreview} onOpenChange={setShowImagePreview}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Select Book Information</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <p className="text-sm text-muted-foreground">
              Select a result to update your book with online information:
            </p>

            <div className="grid gap-4">
              {previewImages.map((result, index) => {
                const imageUrl = result.highResImageUrl || result.thumbnailUrl
                const isSelected = selectedPreviewImage === imageUrl

                return (
                  <div
                    key={index}
                    className={`flex gap-4 p-4 border rounded-lg cursor-pointer transition-all hover:border-primary ${
                      isSelected ? 'border-primary bg-primary/5' : ''
                    }`}
                    onClick={() => handleSelectOnlineBook(result)}
                  >
                    {/* Cover Image */}
                    <div className="shrink-0 w-24 h-36 bg-muted rounded relative overflow-hidden">
                      {imageUrl ? (
                        <Image src={imageUrl} alt={result.title} fill className="object-cover" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <BookOpen className="w-8 h-8 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>

                    {/* Book Info */}
                    <div className="flex-1 space-y-2">
                      <h3 className="font-semibold line-clamp-2">{result.title}</h3>
                      {result.authors && result.authors.length > 0 && (
                        <p className="text-sm text-muted-foreground">{result.authors.join(', ')}</p>
                      )}
                      {result.pageCount && (
                        <p className="text-sm text-muted-foreground">{result.pageCount} pages</p>
                      )}
                      {result.description && (
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {result.description}
                        </p>
                      )}
                    </div>

                    {/* Selection Indicator */}
                    {isSelected && (
                      <div className="shrink-0 flex items-center">
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                          <Download className="w-4 h-4 text-primary-foreground" />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {previewImages.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No results found</div>
            )}
          </div>

          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={handleCancelImageSelection}>
              Cancel
            </Button>
            <Button onClick={handleConfirmImageSelection} disabled={!selectedPreviewImage}>
              Apply Selected Info
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
