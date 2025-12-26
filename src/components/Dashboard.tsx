'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import {
  Library,
  Loader2,
  Search,
  BookOpen,
  BookMarked,
  CheckCircle2,
  XCircle,
  ArrowUp,
} from 'lucide-react'
import { BookCard } from '@/components/BookCard'
import { SeriesCard } from '@/components/SeriesCard'
import { SearchBookDialog } from '@/components/SearchBookDialog'
import { ImportMoonReaderDialog } from '@/components/ImportMoonReaderDialog'
import { UserMenu } from '@/components/UserMenu'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/components/AuthProvider'
import { getUserReadingProgress } from '@/app/(frontend)/actions/books'
import type { ReadProgress, Book, Media, Series } from '@/payload-types'

type ProgressWithBook = ReadProgress & {
  book: Book & { cover?: Media | number | null; series?: Series | number | null }
}

type StatusFilter = 'all' | 'tbr' | 'reading' | 'completed' | 'dnf'

export default function Dashboard() {
  const [progress, setProgress] = useState<ProgressWithBook[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalDocs, setTotalDocs] = useState(0)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [isSearchExpanded, setIsSearchExpanded] = useState(false)
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth()
  const observerRef = useRef<IntersectionObserver | null>(null)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const loadProgress = useCallback(
    async (page: number = 1, append: boolean = false) => {
      if (append) {
        setIsLoadingMore(true)
      } else {
        setIsLoading(true)
      }

      const result = await getUserReadingProgress(page, 20, statusFilter, debouncedSearch)
      if (result.success) {
        if (append) {
          setProgress((prev) => [...prev, ...(result.data as ProgressWithBook[])])
        } else {
          setProgress(result.data as ProgressWithBook[])
        }
        setHasNextPage(result.hasNextPage || false)
        setTotalDocs(result.totalDocs || 0)
        setCurrentPage(page)
      }

      if (append) {
        setIsLoadingMore(false)
      } else {
        setIsLoading(false)
      }
    },
    [statusFilter, debouncedSearch],
  )

  const loadMore = useCallback(() => {
    if (!isLoadingMore && hasNextPage) {
      loadProgress(currentPage + 1, true)
    }
  }, [isLoadingMore, hasNextPage, currentPage, loadProgress])

  // Debounce search query
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 500)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery])

  // Scroll to top button visibility
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 500)
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Set up intersection observer for infinite scroll
  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect()
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isLoadingMore) {
          loadMore()
        }
      },
      { threshold: 0.1 },
    )

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current)
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [hasNextPage, isLoadingMore, loadMore])

  useEffect(() => {
    if (isAuthenticated) {
      loadProgress(1, false)
    } else if (!isAuthLoading) {
      setIsLoading(false)
    }
  }, [isAuthenticated, isAuthLoading, loadProgress])

  // Reload when status filter or debounced search changes
  useEffect(() => {
    if (isAuthenticated) {
      // Store current focus state
      const hadFocus = searchInputRef.current === document.activeElement

      loadProgress(1, false)

      // Restore focus after the update
      if (hadFocus && searchInputRef.current) {
        // Use setTimeout to ensure focus is restored after React finishes rendering
        setTimeout(() => {
          searchInputRef.current?.focus()
        }, 0)
      }
    }
  }, [statusFilter, debouncedSearch, isAuthenticated, loadProgress])

  // Wrapper function for child components to reload from start
  const reloadFromStart = useCallback(() => {
    loadProgress(1, false)
  }, [loadProgress])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Group books by series for display
  const groupBooksBySeries = (progressList: ProgressWithBook[]) => {
    const seriesMap = new Map<
      string,
      {
        series: Series
        books: ProgressWithBook[]
      }
    >()
    const standaloneBooks: ProgressWithBook[] = []

    progressList.forEach((p) => {
      const book = p.book as Book & { series?: Series | number | null }
      const series = book.series && typeof book.series === 'object' ? book.series : null

      if (series && series.id) {
        const seriesId = String(series.id)
        const existing = seriesMap.get(seriesId)
        if (existing) {
          existing.books.push(p)
        } else {
          seriesMap.set(seriesId, {
            series,
            books: [p],
          })
        }
      } else {
        standaloneBooks.push(p)
      }
    })

    return { seriesMap, standaloneBooks }
  }

  const { seriesMap, standaloneBooks } = groupBooksBySeries(progress)

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="container mx-auto px-4 py-4 max-w-7xl">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <Library className="w-8 h-8 text-primary" />
              <h1 className="text-2xl font-bold">Spine</h1>
            </Link>
            <div className="flex items-center gap-4">
              {isAuthenticated && (
                <>
                  <ImportMoonReaderDialog />
                  <SearchBookDialog onBookAdded={reloadFromStart} />
                </>
              )}
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {isLoading || isAuthLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-pulse text-muted-foreground">Loading your library...</div>
          </div>
        ) : !isAuthenticated ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Library className="w-16 h-16 text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Welcome to Spine</h2>
            <p className="text-muted-foreground mb-6">
              Login to start tracking your reading progress
            </p>
          </div>
        ) : totalDocs === 0 && statusFilter === 'all' && !debouncedSearch ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Library className="w-16 h-16 text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Your library is empty</h2>
            <p className="text-muted-foreground mb-6">
              Start tracking your reading by adding your first book
            </p>
            <div className="flex gap-3">
              <SearchBookDialog onBookAdded={reloadFromStart} />
              <ImportMoonReaderDialog />
            </div>
          </div>
        ) : (
          <>
            {/* Filter Bar */}
            <div className="mb-8">
              {/* Status Filter Chips with Search */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Search Input - Expandable */}
                <div
                  className={`relative flex items-center transition-all duration-300 ease-in-out ${
                    isSearchExpanded || searchQuery ? 'w-80' : 'w-12'
                  }`}
                  onMouseEnter={() => setIsSearchExpanded(true)}
                  onMouseLeave={() => {
                    if (!searchQuery && searchInputRef.current !== document.activeElement) {
                      setIsSearchExpanded(false)
                    }
                  }}
                >
                  <div
                    className={`absolute left-3 top-1/2 transform -translate-y-1/2 transition-all duration-300 z-10 ${
                      isSearchExpanded || searchQuery ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <Search className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <button
                    onClick={() => {
                      setIsSearchExpanded(true)
                      setTimeout(() => searchInputRef.current?.focus(), 100)
                    }}
                    className={`absolute left-0 top-1/2 transform -translate-y-1/2 flex items-center justify-center rounded-full transition-all duration-300 px-4 py-2 ${
                      isSearchExpanded || searchQuery
                        ? 'opacity-0 pointer-events-none w-12 h-10'
                        : 'opacity-100 bg-muted text-muted-foreground hover:bg-muted/80 w-12 h-10'
                    }`}
                    aria-label="Open search"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                  <Input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setIsSearchExpanded(true)}
                    onBlur={() => {
                      if (!searchQuery) {
                        setIsSearchExpanded(false)
                      }
                    }}
                    className={`h-10 text-sm transition-all duration-300 rounded-full ${
                      isSearchExpanded || searchQuery
                        ? 'pl-9 pr-9 border-primary/50 shadow-sm opacity-100'
                        : 'pl-3 pr-3 opacity-0 pointer-events-none'
                    }`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => {
                        setSearchQuery('')
                        setIsSearchExpanded(false)
                      }}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors z-10"
                      aria-label="Clear search"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all hover:cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <Library className="w-4 h-4 inline mr-2" />
                  All Books
                </button>
                <button
                  onClick={() => setStatusFilter('reading')}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all hover:cursor-pointer ${
                    statusFilter === 'reading'
                      ? 'bg-green-500 text-white shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <BookOpen className="w-4 h-4 inline mr-2" />
                  Reading
                </button>
                <button
                  onClick={() => setStatusFilter('tbr')}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all hover:cursor-pointer ${
                    statusFilter === 'tbr'
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <BookMarked className="w-4 h-4 inline mr-2" />
                  To Be Read
                </button>
                <button
                  onClick={() => setStatusFilter('completed')}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all hover:cursor-pointer ${
                    statusFilter === 'completed'
                      ? 'bg-purple-500 text-white shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 inline mr-2" />
                  Completed
                </button>
                <button
                  onClick={() => setStatusFilter('dnf')}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all hover:cursor-pointer ${
                    statusFilter === 'dnf'
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <XCircle className="w-4 h-4 inline mr-2" />
                  Did Not Finish
                </button>

                {/* Book Counter */}
                <div className="ml-auto flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-full">
                  <span className="text-sm font-medium">
                    {progress.length} of {totalDocs}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    book{totalDocs !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* Books Grid */}
            {progress.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {/* Render series cards first */}
                {Array.from(seriesMap.values()).map(({ series, books }) => (
                  <SeriesCard
                    key={series.id}
                    series={series}
                    books={books}
                    onUpdate={reloadFromStart}
                  />
                ))}
                {/* Render standalone books */}
                {standaloneBooks.map((p) => (
                  <BookCard key={p.id} progress={p} onUpdate={reloadFromStart} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Search className="w-16 h-16 text-muted-foreground/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No books found</h2>
                <p className="text-muted-foreground mb-6">
                  {searchQuery
                    ? `No books match "${searchQuery}"`
                    : 'Try changing the filter to see more books'}
                </p>
              </div>
            )}
          </>
        )}

        {/* Infinite scroll trigger and loading indicator */}
        {progress.length > 0 && (
          <div ref={loadMoreRef} className="py-8 flex justify-center">
            {isLoadingMore && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Loading more books...</span>
              </div>
            )}
            {!hasNextPage && !isLoadingMore && progress.length >= 20 && (
              <p className="text-sm text-muted-foreground">
                You've reached the end of your library
              </p>
            )}
          </div>
        )}
      </div>

      {/* Scroll to top button */}
      {showScrollTop && (
        <Button
          onClick={scrollToTop}
          size="icon"
          className="fixed bottom-8 right-8 h-12 w-12 rounded-full shadow-lg z-40"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" />
        </Button>
      )}
    </div>
  )
}
