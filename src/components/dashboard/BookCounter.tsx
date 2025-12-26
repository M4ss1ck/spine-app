'use client'

interface BookCounterProps {
  currentCount: number
  totalCount: number
}

export function BookCounter({ currentCount, totalCount }: BookCounterProps) {
  return (
    <div className="ml-auto flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-full">
      <span className="text-sm font-medium">
        {currentCount} of {totalCount}
      </span>
      <span className="text-xs text-muted-foreground">book{totalCount !== 1 ? 's' : ''}</span>
    </div>
  )
}
