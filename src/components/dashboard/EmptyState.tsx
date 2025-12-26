'use client'

import { Library, Search } from 'lucide-react'
import { SearchBookDialog } from '@/components/SearchBookDialog'
import { ImportMoonReaderDialog } from '@/components/ImportMoonReaderDialog'

interface EmptyStateProps {
  type: 'not-authenticated' | 'empty-library' | 'no-results'
  searchQuery?: string
  onBookAdded?: () => void
}

export function EmptyState({ type, searchQuery, onBookAdded }: EmptyStateProps) {
  if (type === 'not-authenticated') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Library className="w-16 h-16 text-muted-foreground/50 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Welcome to Spine</h2>
        <p className="text-muted-foreground mb-6">Login to start tracking your reading progress</p>
      </div>
    )
  }

  if (type === 'empty-library') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Library className="w-16 h-16 text-muted-foreground/50 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Your library is empty</h2>
        <p className="text-muted-foreground mb-6">
          Start tracking your reading by adding your first book
        </p>
        <div className="flex gap-3">
          <SearchBookDialog onBookAdded={onBookAdded} />
          <ImportMoonReaderDialog />
        </div>
      </div>
    )
  }

  if (type === 'no-results') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Search className="w-16 h-16 text-muted-foreground/50 mb-4" />
        <h2 className="text-xl font-semibold mb-2">No books found</h2>
        <p className="text-muted-foreground mb-6">
          {searchQuery
            ? `No books match "${searchQuery}"`
            : 'Try changing the filter to see more books'}
        </p>
      </div>
    )
  }

  return null
}
