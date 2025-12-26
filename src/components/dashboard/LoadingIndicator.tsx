'use client'

import { Loader2 } from 'lucide-react'

interface LoadingIndicatorProps {
  isLoadingMore?: boolean
  hasNextPage?: boolean
  progressLength?: number
}

export function LoadingIndicator({
  isLoadingMore = false,
  hasNextPage = false,
  progressLength = 0,
}: LoadingIndicatorProps) {
  if (isLoadingMore) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading more books...</span>
      </div>
    )
  }

  if (!hasNextPage && !isLoadingMore && progressLength >= 20) {
    return <p className="text-sm text-muted-foreground">You've reached the end of your library</p>
  }

  return null
}
