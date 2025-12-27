'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import { BookOpen } from 'lucide-react'

interface BookCoverProps {
  src: string | null | undefined
  alt: string
  fill?: boolean
  sizes?: string
  className?: string
  priority?: boolean
  /** Optional overlay content to show on top of the image */
  children?: ReactNode
}

/**
 * A book cover image component with error handling.
 * Shows a placeholder icon if the image fails to load or is not available.
 */
export function BookCover({
  src,
  alt,
  fill = true,
  sizes = '(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw',
  className = 'object-cover',
  priority = false,
  children,
}: BookCoverProps) {
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Show placeholder if no src or if there was an error loading the image
  if (!src || hasError) {
    return (
      <>
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <BookOpen className="w-12 h-12 text-muted-foreground/50" />
        </div>
        {children}
      </>
    )
  }

  return (
    <>
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted animate-pulse">
          <BookOpen className="w-12 h-12 text-muted-foreground/30" />
        </div>
      )}
      <Image
        src={src}
        alt={alt}
        fill={fill}
        sizes={sizes}
        className={`${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        priority={priority}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setHasError(true)
          setIsLoading(false)
        }}
      />
      {children}
    </>
  )
}
