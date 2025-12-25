'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { BookOpen } from 'lucide-react'
import type { ReadProgress, Book, Media } from '@/payload-types'
import { EditBookDialog } from './EditBookDialog'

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
  // We use this for display only now
  const currentPage = progress.currentPage || 0
  const pageCount = book.pageCount || 100
  const progressPercent = Math.min(Math.round((currentPage / pageCount) * 100), 100)

  const coverUrl = book.cover && typeof book.cover === 'object' ? book.cover.url : null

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
        onClick={() => setIsEditing(true)}
      >
        <div className="relative aspect-[2/3] bg-muted">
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

          {/* Hover overlay hint */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
            <span className="bg-background/80 text-foreground px-3 py-1 rounded text-xs font-medium backdrop-blur-sm">
              Edit
            </span>
          </div>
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
