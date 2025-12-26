'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { ArrowUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/components/AuthProvider'
import { getUserReadingProgress } from '@/app/(frontend)/actions/books'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { SearchBar } from '@/components/dashboard/SearchBar'
import { StatusFilters } from '@/components/dashboard/StatusFilters'
import { BookCounter } from '@/components/dashboard/BookCounter'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { BooksGrid } from '@/components/dashboard/BooksGrid'
import { LoadingIndicator } from '@/components/dashboard/LoadingIndicator'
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

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <DashboardHeader isAuthenticated={isAuthenticated} onBookAdded={reloadFromStart} />

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {isLoading || isAuthLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-pulse text-muted-foreground">Loading your library...</div>
          </div>
        ) : !isAuthenticated ? (
          <EmptyState type="not-authenticated" />
        ) : totalDocs === 0 && statusFilter === 'all' && !debouncedSearch ? (
          <EmptyState type="empty-library" onBookAdded={reloadFromStart} />
        ) : (
          <>
            {/* Filter Bar */}
            <div className="mb-8">
              {/* Status Filter Chips with Search */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Search Input - Expandable */}
                <SearchBar
                  searchQuery={searchQuery}
                  isSearchExpanded={isSearchExpanded}
                  onSearchChange={setSearchQuery}
                  onExpandChange={setIsSearchExpanded}
                  searchInputRef={searchInputRef}
                />
                <StatusFilters activeFilter={statusFilter} onFilterChange={setStatusFilter} />

                {/* Book Counter */}
                <BookCounter currentCount={progress.length} totalCount={totalDocs} />
              </div>
            </div>

            {/* Books Grid */}
            {progress.length > 0 ? (
              <BooksGrid progress={progress} onUpdate={reloadFromStart} />
            ) : (
              <EmptyState type="no-results" searchQuery={searchQuery} />
            )}
          </>
        )}

        {/* Infinite scroll trigger and loading indicator */}
        {progress.length > 0 && (
          <div ref={loadMoreRef} className="py-8 flex justify-center">
            <LoadingIndicator
              isLoadingMore={isLoadingMore}
              hasNextPage={hasNextPage}
              progressLength={progress.length}
            />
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
