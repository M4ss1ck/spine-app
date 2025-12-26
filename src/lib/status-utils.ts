export function getStatusColor(status: string): string {
  switch (status) {
    case 'reading':
      return 'bg-green-500/20 text-green-400'
    case 'completed':
      return 'bg-blue-500/20 text-blue-400'
    case 'dnf':
      return 'bg-red-500/20 text-red-400'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'tbr':
      return 'To Read'
    case 'reading':
      return 'Reading'
    case 'completed':
      return 'Completed'
    case 'dnf':
      return 'DNF'
    default:
      return status
  }
}
