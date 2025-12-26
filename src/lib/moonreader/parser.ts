import JSZip from 'jszip'
import initSqlJs, { Database } from 'sql.js'

export interface MoonReaderBook {
  _id: string
  filename: string
  lowerFilename: string
  author: string
  description: string
  category: string
  thumbFile: string
  coverFile: string
  addTime: number
  favorite: number
  downloadUrl: string
  rate: number
  bak1: number
  bak2: number
}

export interface MoonReaderStatistic {
  _id: string
  filename: string
  usedTime: number
  readWords: number
  beginDate: string
  endDate: string
}

export interface ParsedMoonReaderData {
  books: MoonReaderBook[]
  statistics: MoonReaderStatistic[]
}

let sqlPromise: Promise<initSqlJs.SqlJsStatic> | null = null

async function getSqlJs() {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: (file: string) => `https://sql.js.org/dist/${file}`,
    })
  }
  return sqlPromise
}

export async function parseMoonReaderBackup(file: File): Promise<ParsedMoonReaderData> {
  try {
    // Load the .mrpro file as a zip
    const zip = await JSZip.loadAsync(file)

    // Find .tag files that might be SQLite databases
    const tagFiles = Object.keys(zip.files).filter((name) => name.endsWith('.tag'))

    const SQL = await getSqlJs()
    const books: MoonReaderBook[] = []
    const statistics: MoonReaderStatistic[] = []

    // Try to parse each .tag file as a SQLite database
    for (const tagFileName of tagFiles) {
      try {
        const fileData = await zip.files[tagFileName].async('uint8array')
        const db = new SQL.Database(fileData)

        // Check if this database has a books table
        const tablesResult = db.exec("SELECT name FROM sqlite_master WHERE type='table'")

        if (tablesResult.length > 0) {
          const tables = tablesResult[0].values.map((row: any) => row[0] as string)

          // Try to read books table
          if (tables.includes('books')) {
            try {
              const booksResult = db.exec('SELECT * FROM books')
              if (booksResult.length > 0) {
                const columns = booksResult[0].columns
                const rows = booksResult[0].values

                rows.forEach((row: any) => {
                  const book: any = {}
                  columns.forEach((col: string, idx: number) => {
                    book[col] = row[idx]
                  })
                  books.push(book as MoonReaderBook)
                })
              }
            } catch (e) {
              console.warn(`Could not read books table from ${tagFileName}:`, e)
            }
          }

          // Try to read statistics table
          if (tables.includes('statistics')) {
            try {
              const statsResult = db.exec('SELECT * FROM statistics')
              if (statsResult.length > 0) {
                const columns = statsResult[0].columns
                const rows = statsResult[0].values

                rows.forEach((row: any) => {
                  const stat: any = {}
                  columns.forEach((col: string, idx: number) => {
                    stat[col] = row[idx]
                  })
                  statistics.push(stat as MoonReaderStatistic)
                })
              }
            } catch (e) {
              console.warn(`Could not read statistics table from ${tagFileName}:`, e)
            }
          }
        }

        db.close()
      } catch (e) {
        // Not a valid SQLite file, skip it
        console.warn(`${tagFileName} is not a valid SQLite database:`, e)
      }
    }

    return { books, statistics }
  } catch (error) {
    console.error('Error parsing Moon+ Reader backup:', error)
    throw new Error('Failed to parse Moon+ Reader backup file')
  }
}

export function formatReadingTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

/**
 * Extract just the filename from a path (removes /sdcard/Books/ etc.)
 */
export function extractFilename(path: string): string {
  if (!path) return ''
  const lastSlash = path.lastIndexOf('/')
  return lastSlash >= 0 ? path.substring(lastSlash + 1) : path
}

/**
 * Extract book title from filename (remove extension and path)
 */
export function extractBookTitle(filename: string): string {
  const cleanFilename = extractFilename(filename)
  return cleanFilename.replace(/\.(epub|pdf|mobi|azw3?)$/i, '') || 'Unknown Book'
}
