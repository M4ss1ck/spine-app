'use client'

import Link from 'next/link'
import { Library } from 'lucide-react'
import { SearchBookDialog } from '@/components/SearchBookDialog'
import { ImportMoonReaderDialog } from '@/components/ImportMoonReaderDialog'
import { UserMenu } from '@/components/UserMenu'

interface DashboardHeaderProps {
  isAuthenticated: boolean
  onBookAdded: () => void
}

export function DashboardHeader({ isAuthenticated, onBookAdded }: DashboardHeaderProps) {
  return (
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
                <SearchBookDialog onBookAdded={onBookAdded} />
              </>
            )}
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  )
}
