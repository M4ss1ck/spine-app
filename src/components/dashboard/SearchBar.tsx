'use client'

import { useRef } from 'react'
import { Search, XCircle } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface SearchBarProps {
  searchQuery: string
  isSearchExpanded: boolean
  onSearchChange: (value: string) => void
  onExpandChange: (expanded: boolean) => void
  searchInputRef: React.RefObject<HTMLInputElement | null>
}

export function SearchBar({
  searchQuery,
  isSearchExpanded,
  onSearchChange,
  onExpandChange,
  searchInputRef,
}: SearchBarProps) {
  return (
    <div
      className={`relative flex items-center transition-all duration-300 ease-in-out ${
        isSearchExpanded || searchQuery ? 'w-80' : 'w-12'
      }`}
      onMouseEnter={() => onExpandChange(true)}
      onMouseLeave={() => {
        if (!searchQuery && searchInputRef.current !== document.activeElement) {
          onExpandChange(false)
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
          onExpandChange(true)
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
        onChange={(e) => onSearchChange(e.target.value)}
        onFocus={() => onExpandChange(true)}
        onBlur={() => {
          if (!searchQuery) {
            onExpandChange(false)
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
            onSearchChange('')
            onExpandChange(false)
          }}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors z-10"
          aria-label="Clear search"
        >
          <XCircle className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}
