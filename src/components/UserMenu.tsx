'use client'

import { LogOut, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LoginDialog } from '@/components/LoginDialog'
import { useAuth } from '@/components/AuthProvider'

export function UserMenu() {
  const { user, isLoading, isAuthenticated, logout } = useAuth()

  if (isLoading) {
    return <div className="w-24 h-9 bg-muted animate-pulse rounded-md" />
  }

  if (!isAuthenticated) {
    return <LoginDialog />
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <User className="w-4 h-4" />
        <span className="hidden sm:inline">{user?.name || user?.email}</span>
      </div>
      <Button variant="ghost" size="sm" onClick={logout}>
        <LogOut className="w-4 h-4" />
        <span className="hidden sm:inline ml-2">Logout</span>
      </Button>
    </div>
  )
}
