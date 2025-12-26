'use client'

import { Library, BookOpen, BookMarked, CheckCircle2, XCircle } from 'lucide-react'

type StatusFilter = 'all' | 'tbr' | 'reading' | 'completed' | 'dnf'

interface StatusFiltersProps {
  activeFilter: StatusFilter
  onFilterChange: (filter: StatusFilter) => void
}

export function StatusFilters({ activeFilter, onFilterChange }: StatusFiltersProps) {
  const filters = [
    {
      id: 'all' as const,
      label: 'All Books',
      icon: Library,
      activeClass: 'bg-primary text-primary-foreground shadow-sm',
    },
    {
      id: 'reading' as const,
      label: 'Reading',
      icon: BookOpen,
      activeClass: 'bg-green-500 text-white shadow-sm',
    },
    {
      id: 'tbr' as const,
      label: 'To Be Read',
      icon: BookMarked,
      activeClass: 'bg-blue-500 text-white shadow-sm',
    },
    {
      id: 'completed' as const,
      label: 'Completed',
      icon: CheckCircle2,
      activeClass: 'bg-purple-500 text-white shadow-sm',
    },
    {
      id: 'dnf' as const,
      label: 'Did Not Finish',
      icon: XCircle,
      activeClass: 'bg-orange-500 text-white shadow-sm',
    },
  ]

  return (
    <>
      {filters.map((filter) => {
        const Icon = filter.icon
        return (
          <button
            key={filter.id}
            onClick={() => onFilterChange(filter.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all hover:cursor-pointer ${
              activeFilter === filter.id
                ? filter.activeClass
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            <Icon className="w-4 h-4 inline mr-2" />
            {filter.label}
          </button>
        )
      })}
    </>
  )
}
