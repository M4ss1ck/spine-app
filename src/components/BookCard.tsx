'use client'

import Image from 'next/image'
import { useState, useTransition } from 'react'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { BookOpen, Check } from 'lucide-react'
import { updateReadProgress } from '@/app/(frontend)/actions/books'
import type { ReadProgress, Book, Media } from '@/payload-types'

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
  const [currentPage, setCurrentPage] = useState(progress.currentPage || 0)
  const [isEditing, setIsEditing] = useState(false)
  const [isPending, startTransition] = useTransition()

  const pageCount = book.pageCount || 100
  const progressPercent = Math.min(Math.round((currentPage / pageCount) * 100), 100)

  const coverUrl = book.cover && typeof book.cover === 'object' ? book.cover.url : null

  const handlePageUpdate = () => {
    startTransition(async () => {
      const result = await updateReadProgress(progress.id, { currentPage })
      if (result.success) {
        setIsEditing(false)
        onUpdate?.()
      }
    })
  }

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
    <Card className="overflow-hidden group hover:shadow-lg transition-shadow">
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
          className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(progress.status)}`}
        >
          {getStatusLabel(progress.status)}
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

      {progress.status === 'reading' && (
        <CardFooter className="p-4 pt-0">
          {isEditing ? (
            <div className="flex gap-2 w-full">
              <Input
                type="number"
                value={currentPage}
                onChange={(e) => setCurrentPage(Number(e.target.value))}
                min={0}
                max={pageCount}
                className="h-8"
              />
              <Button size="sm" onClick={handlePageUpdate} disabled={isPending} className="h-8">
                <Check className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="w-full h-8"
            >
              Update Progress
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  )
}
