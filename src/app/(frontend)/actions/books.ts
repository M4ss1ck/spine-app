'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { cookies } from 'next/headers'
import {
  downloadCoverImage,
  generateCoverFilename,
  type BookSearchResult,
  searchGoogleBooks,
} from '@/lib/google-books'
import type { MoonReaderBook } from '@/lib/moonreader/parser'

/**
 * Search for books using Google Books API
 */
export async function searchBooks(query: string): Promise<BookSearchResult[]> {
  if (!query.trim()) {
    return []
  }

  try {
    const cleanQuery = query.replace(/_/g, ' ')
    return await searchGoogleBooks(cleanQuery, 20)
  } catch (error) {
    console.error('Error searching books:', error)
    throw new Error('Failed to search books. Please try again.')
  }
}

export interface SaveBookOptions {
  status?: 'tbr' | 'reading' | 'completed' | 'dnf'
  seriesId?: number
  seriesName?: string
  volumeNumber?: number
  // Editable fields
  googleBooksId?: string
  title?: string
  authors?: string[]
  description?: string
  pageCount?: number
  coverUrl?: string
  isbn?: string
}

export interface SaveBookResult {
  success: boolean
  bookId?: number
  progressId?: number
  error?: string
}

/**
 * Save a book to the database
 * Accepts full book details to allow editing before saving.
 * Always creates a new book entry (personal copy/fork).
 */
export async function saveBook(options: SaveBookOptions): Promise<SaveBookResult> {
  const payload = await getPayload({ config })

  // Get current user from cookies
  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) {
    return { success: false, error: 'You must be logged in to add books' }
  }

  // Verify user and get their ID
  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })

  if (!user) {
    return { success: false, error: 'Invalid authentication' }
  }

  try {
    let coverId: number | undefined

    // Use provided fields or defaults
    const bookTitle = options.title || 'Untitled'
    // Ensure authors is always an array of objects for Payload
    const authorsList = options.authors?.map((name) => ({ name })) || []

    // Download cover if URL provided
    if (options.coverUrl) {
      try {
        const imageBuffer = await downloadCoverImage(options.coverUrl)
        const filename = generateCoverFilename(bookTitle, options.googleBooksId || 'manual')

        const uploadedMedia = await payload.create({
          collection: 'media',
          data: {
            alt: `Cover of ${bookTitle}`,
          },
          file: {
            data: imageBuffer,
            name: filename,
            mimetype: 'image/jpeg',
            size: imageBuffer.length,
          },
        })

        coverId = uploadedMedia.id
      } catch (imageError) {
        console.error('Error downloading cover image:', imageError)
        // Continue without cover
      }
    }

    // Handle series: use provided seriesId or create/find by name
    let seriesId: number | undefined = options.seriesId
    if (!seriesId && options.seriesName) {
      // Try to find existing series by name
      const existingSeries = await payload.find({
        collection: 'series',
        where: { name: { equals: options.seriesName } },
        limit: 1,
      })

      if (existingSeries.docs.length > 0) {
        seriesId = existingSeries.docs[0].id
      } else {
        // Create new series
        const newSeries = await payload.create({
          collection: 'series',
          data: { name: options.seriesName },
        })
        seriesId = newSeries.id
      }
    }

    // Create the book - ALWAYS create new entry (fork/personal copy)
    const newBook = await payload.create({
      collection: 'books',
      data: {
        createdBy: user.id,
        title: bookTitle,
        authors: authorsList,
        description: options.description,
        isbn: options.isbn,
        cover: coverId,
        pageCount: options.pageCount,
        googleBooksId: options.googleBooksId,
        series: seriesId,
        volumeNumber: options.volumeNumber,
      },
    })

    const bookId = newBook.id

    // Create reading progress entry
    const progress = await payload.create({
      collection: 'read-progress',
      data: {
        user: user.id,
        book: bookId,
        status: options.status || 'tbr',
        currentPage: 0,
      },
    })

    return {
      success: true,
      bookId,
      progressId: progress.id,
    }
  } catch (error) {
    console.error('Error saving book:', error)
    return { success: false, error: 'Failed to save book. Please try again.' }
  }
}

export interface UpdateProgressData {
  status?: 'tbr' | 'reading' | 'completed' | 'dnf'
  currentPage?: number
}

export interface UpdateProgressResult {
  success: boolean
  error?: string
}

/**
 * Update reading progress for a book
 */
export async function updateReadProgress(
  progressId: number,
  data: UpdateProgressData,
): Promise<UpdateProgressResult> {
  const payload = await getPayload({ config })

  // Get current user from cookies
  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) {
    return { success: false, error: 'You must be logged in' }
  }

  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })

  if (!user) {
    return { success: false, error: 'Invalid authentication' }
  }

  try {
    // Verify ownership before updating
    const progress = await payload.findByID({
      collection: 'read-progress',
      id: progressId,
    })

    const progressUserId = typeof progress.user === 'object' ? progress.user.id : progress.user

    if (progressUserId !== user.id) {
      return { success: false, error: 'You can only update your own progress' }
    }

    await payload.update({
      collection: 'read-progress',
      id: progressId,
      data: {
        ...(data.status && { status: data.status }),
        ...(typeof data.currentPage === 'number' && { currentPage: data.currentPage }),
      },
    })

    return { success: true }
  } catch (error) {
    console.error('Error updating progress:', error)
    return { success: false, error: 'Failed to update progress' }
  }
}

/**
 * Get user's reading progress with book details
 */
export async function getUserReadingProgress(
  page: number = 1,
  limit: number = 20,
  status?: 'tbr' | 'reading' | 'completed' | 'dnf' | 'all',
  searchQuery?: string,
) {
  const payload = await getPayload({ config })

  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) {
    return {
      success: false,
      error: 'You must be logged in',
      data: [],
      hasNextPage: false,
      totalDocs: 0,
    }
  }

  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })

  if (!user) {
    return {
      success: false,
      error: 'Invalid authentication',
      data: [],
      hasNextPage: false,
      totalDocs: 0,
    }
  }

  try {
    // Build where clause
    const whereClause: any = { user: { equals: user.id } }

    // Add status filter if specified and not 'all'
    if (status && status !== 'all') {
      whereClause.status = { equals: status }
    }

    // Add search filter if provided
    if (searchQuery && searchQuery.trim()) {
      const searchConditions: any[] = []

      // Search in book title
      searchConditions.push({
        'book.title': {
          contains: searchQuery.trim(),
        },
      })

      // Search in book authors (join search)
      searchConditions.push({
        'book.authors.name': {
          contains: searchQuery.trim(),
        },
      })

      // Search in series name
      searchConditions.push({
        'book.series.name': {
          contains: searchQuery.trim(),
        },
      })

      // Add OR condition for search
      whereClause.or = searchConditions
    }

    const progress = await payload.find({
      collection: 'read-progress',
      where: whereClause,
      depth: 2, // Populate book and cover
      sort: '-updatedAt',
      page,
      limit,
    })

    return {
      success: true,
      data: progress.docs,
      hasNextPage: progress.hasNextPage,
      totalDocs: progress.totalDocs,
      page: progress.page,
      totalPages: progress.totalPages,
    }
  } catch (error) {
    console.error('Error fetching progress:', error)
    return {
      success: false,
      error: 'Failed to fetch progress',
      data: [],
      hasNextPage: false,
      totalDocs: 0,
    }
  }
}

export interface UpdateBookData {
  title?: string
  authors?: string[]
  description?: string
  pageCount?: number
  seriesName?: string
  volumeNumber?: number
  status?: 'tbr' | 'reading' | 'completed' | 'dnf'
  coverUrl?: string
}

/**
 * Update a book entry and its progress
 */
export async function updateBook(
  bookId: number,
  progressId: number,
  data: UpdateBookData,
): Promise<{ success: boolean; error?: string }> {
  console.log('updateBook called with:', { bookId, progressId, data })
  const payload = await getPayload({ config })
  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) return { success: false, error: 'Unauthorized' }

  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
  if (!user) return { success: false, error: 'Unauthorized' }

  try {
    // 1. Update Progress Status
    if (data.status) {
      // Verify ownership of progress
      const progress = await payload.findByID({
        collection: 'read-progress',
        id: progressId,
      })

      const progressUserId = typeof progress.user === 'object' ? progress.user.id : progress.user
      if (progressUserId !== user.id) {
        return { success: false, error: 'Unauthorized' }
      }

      await payload.update({
        collection: 'read-progress',
        id: progressId,
        data: { status: data.status },
      })
    }

    // 2. Update Book Details
    // Check if user has progress for this book
    const progress = await payload.findByID({
      collection: 'read-progress',
      id: progressId,
    })
    const bookIdFromProgress = typeof progress.book === 'object' ? progress.book.id : progress.book

    if (bookIdFromProgress !== bookId) {
      return { success: false, error: 'Mismatch between progress and book' }
    }

    // Update Book Fields
    const bookData: any = {}
    if (data.title) bookData.title = data.title
    if (data.authors) bookData.authors = data.authors.map((name) => ({ name }))
    if (data.description) bookData.description = data.description
    if (data.pageCount) bookData.pageCount = data.pageCount
    if (data.volumeNumber !== undefined) bookData.volumeNumber = data.volumeNumber

    // Handle Series Update
    if (data.seriesName) {
      const existingSeries = await payload.find({
        collection: 'series',
        where: { name: { equals: data.seriesName } },
        limit: 1,
      })

      if (existingSeries.docs.length > 0) {
        bookData.series = existingSeries.docs[0].id
      } else {
        const newSeries = await payload.create({
          collection: 'series',
          data: { name: data.seriesName },
        })
        bookData.series = newSeries.id
      }
    }

    // Handle Cover URL (including base64 data URLs)
    if (data.coverUrl) {
      try {
        let imageBuffer: Buffer
        let mimeType = 'image/jpeg'

        // Check if it's a base64 data URL
        if (data.coverUrl.startsWith('data:image/')) {
          // Extract mime type and base64 data
          const matches = data.coverUrl.match(/^data:([^;]+);base64,(.+)$/)
          if (matches) {
            mimeType = matches[1]
            const base64Data = matches[2]
            imageBuffer = Buffer.from(base64Data, 'base64')
          } else {
            throw new Error('Invalid base64 image format')
          }
        } else {
          // Regular URL - download it
          imageBuffer = await downloadCoverImage(data.coverUrl)
        }

        const filename = generateCoverFilename(data.title || 'updated', 'manual-update')
        const uploadedMedia = await payload.create({
          collection: 'media',
          data: { alt: `Cover of ${data.title}` },
          file: {
            data: imageBuffer,
            name: filename,
            mimetype: mimeType,
            size: imageBuffer.length,
          },
        })
        bookData.cover = uploadedMedia.id
      } catch (e) {
        console.error('Error updating cover:', e)
      }
    }

    if (Object.keys(bookData).length > 0) {
      await payload.update({
        collection: 'books',
        id: bookId,
        data: bookData,
        overrideAccess: true, // Needed because default access is update: admin only
      })
    }

    return { success: true }
  } catch (error) {
    console.error('Error updating book:', error)
    return { success: false, error: 'Failed to update book' }
  }
}

/**
 * Delete a book entry and its progress
 */
export async function deleteBook(
  bookId: number,
  progressId: number,
): Promise<{ success: boolean; error?: string }> {
  const payload = await getPayload({ config })
  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) return { success: false, error: 'Unauthorized' }

  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
  if (!user) return { success: false, error: 'Unauthorized' }

  try {
    // Verify ownership of progress
    const progress = await payload.findByID({
      collection: 'read-progress',
      id: progressId,
    })

    const progressUserId = typeof progress.user === 'object' ? progress.user.id : progress.user
    if (progressUserId !== user.id) {
      return { success: false, error: 'Unauthorized' }
    }

    // Delete Progress
    await payload.delete({
      collection: 'read-progress',
      id: progressId,
    })

    // Delete Book (user can delete their own books via access control)
    await payload.delete({
      collection: 'books',
      id: bookId,
    })

    return { success: true }
  } catch (error) {
    console.error('Error deleting book:', error)
    return { success: false, error: 'Failed to delete book' }
  }
}

export interface ImportMoonReaderBookData {
  filename: string
  author?: string
  usedTime?: number
  readWords?: number
}

export interface ImportBooksResult {
  success: boolean
  imported: number
  failed: number
  errors?: string[]
}

/**
 * Import books from Moon+ Reader backup
 */
export async function importMoonReaderBooks(
  books: ImportMoonReaderBookData[],
): Promise<ImportBooksResult> {
  const payload = await getPayload({ config })

  // Get current user from cookies
  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) {
    return { success: false, imported: 0, failed: books.length, errors: ['You must be logged in'] }
  }

  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })

  if (!user) {
    return { success: false, imported: 0, failed: books.length, errors: ['Invalid authentication'] }
  }

  let imported = 0
  const errors: string[] = []

  for (const bookData of books) {
    try {
      // Extract just the filename from the path (remove /sdcard/Books/ etc.)
      const cleanFilename = bookData.filename.includes('/')
        ? bookData.filename.substring(bookData.filename.lastIndexOf('/') + 1)
        : bookData.filename

      // Extract book title from filename (remove extension)
      const title = cleanFilename?.replace(/\.(epub|pdf|mobi|azw3?)$/i, '') || 'Unknown Book'

      // Prepare authors array
      const authorsList = bookData.author
        ? bookData.author.split(/[,;]/).map((name) => ({ name: name.trim() }))
        : []
      console.log('authorsList:', authorsList)

      // Determine reading status based on reading time
      let status: 'tbr' | 'reading' | 'completed' | 'dnf' = 'completed'
      if (bookData.usedTime && bookData.usedTime > 0) {
        // If they've spent time reading, mark as completed
        status = 'completed'
      } else {
        status = 'tbr'
      }

      // Check if book already exists for this user
      const existingProgress = await payload.find({
        collection: 'read-progress',
        where: {
          and: [
            { user: { equals: user.id } },
            {
              'book.title': { equals: title },
            },
          ],
        },
        limit: 1,
      })

      if (existingProgress.docs.length > 0) {
        // Skip if already imported
        console.log(`Book already exists: ${title}`)
        continue
      }

      // Create the book
      const newBook = await payload.create({
        collection: 'books',
        data: {
          createdBy: user.id,
          title,
          authors: authorsList,
        },
      })

      // Create reading progress entry
      await payload.create({
        collection: 'read-progress',
        data: {
          user: user.id,
          book: newBook.id,
          status,
          currentPage: 0,
        },
      })

      imported++
    } catch (error) {
      console.error(`Error importing book ${bookData.filename}:`, error)
      errors.push(`Failed to import ${bookData.filename}`)
    }
  }

  return {
    success: imported > 0,
    imported,
    failed: books.length - imported,
    errors: errors.length > 0 ? errors : undefined,
  }
}
