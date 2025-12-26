'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { BookOpen, Pencil } from 'lucide-react'
import type { ReadProgress, Book, Media } from '@/payload-types'
import { EditBookDialog } from './EditBookDialog'
import { getStatusColor, getStatusLabel } from '@/lib/status-utils'
import { Button } from './ui/button'

interface BookCardProps {
  progress: ReadProgress & {
    book: Book & {
      cover?: Media | number | null
    }
  }
  onUpdate?: () => void
}

export function BookCard({ progress, onUpdate }: BookCardProps) {
  const book = progress.book as Book & { cover?: Media | null }
  const [isEditing, setIsEditing] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  // We use this for display only now
  const currentPage = progress.currentPage || 0
  const pageCount = book.pageCount || 100
  const progressPercent = Math.min(Math.round((currentPage / pageCount) * 100), 100)

  const coverUrl = book.cover && typeof book.cover === 'object' ? book.cover.url : null

  return (
    <>
      <Card
        className="overflow-hidden group hover:shadow-lg transition-shadow cursor-pointer relative"
        onClick={() => setIsEditing(true)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="relative aspect-2/3 bg-muted">
          {coverUrl ? (
            <Image
              src={coverUrl}
              alt={book.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-muted-foreground/50" />
            </div>
          )}

          {/* Status badge */}
          <div
            className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium z-10 ${getStatusColor(progress.status)}`}
          >
            {getStatusLabel(progress.status)}
          </div>

          {/* Edit button */}
          <Button
            size="sm"
            variant="secondary"
            className="absolute top-2 left-2 h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity z-10"
            onClick={(e) => {
              e.stopPropagation()
              setIsEditing(true)
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>

          {/* Hover overlay with description */}
          {isHovered && book.description && (
            <div className="absolute inset-0 bg-black/30 transition-opacity flex flex-col justify-start p-4 z-5 overflow-hidden">
              <div
                className="prose prose-sm prose-invert max-w-none text-white"
                dangerouslySetInnerHTML={{ __html: book.description }}
              />
            </div>
          )}
        </div>

        <CardContent className="p-4">
          <h3 className="font-semibold line-clamp-2 mb-1">{book.title}</h3>
          {book.authors && book.authors.length > 0 && (
            <p className="text-sm text-muted-foreground line-clamp-1">
              {book.authors.map((a) => a.name).join(', ')}
            </p>
          )}

          {progress.status === 'reading' && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>
                  Page {currentPage} of {pageCount}
                </span>
                <span>{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} className="h-1.5" />
            </div>
          )}
        </CardContent>
      </Card>

      {isEditing && (
        <EditBookDialog
          open={isEditing}
          onOpenChange={setIsEditing}
          progress={progress}
          onUpdate={onUpdate || (() => {})}
        />
      )}
    </>
  )
}
