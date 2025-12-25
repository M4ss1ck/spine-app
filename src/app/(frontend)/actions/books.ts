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

/**
 * Search for books using Google Books API
 */
export async function searchBooks(query: string): Promise<BookSearchResult[]> {
  if (!query.trim()) {
    return []
  }

  try {
    return await searchGoogleBooks(query, 10)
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
export async function getUserReadingProgress() {
  const payload = await getPayload({ config })

  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) {
    return { success: false, error: 'You must be logged in', data: [] }
  }

  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })

  if (!user) {
    return { success: false, error: 'Invalid authentication', data: [] }
  }

  try {
    const progress = await payload.find({
      collection: 'read-progress',
      where: { user: { equals: user.id } },
      depth: 2, // Populate book and cover
      sort: '-updatedAt',
    })

    return {
      success: true,
      data: progress.docs,
    }
  } catch (error) {
    console.error('Error fetching progress:', error)
    return { success: false, error: 'Failed to fetch progress', data: [] }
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

    // Handle Cover URL
    if (data.coverUrl) {
      try {
        const imageBuffer = await downloadCoverImage(data.coverUrl)
        const filename = generateCoverFilename(data.title || 'updated', 'manual-update')
        const uploadedMedia = await payload.create({
          collection: 'media',
          data: { alt: `Cover of ${data.title}` },
          file: {
            data: imageBuffer,
            name: filename,
            mimetype: 'image/jpeg',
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

    // Delete Book (Since we assume personal copy/fork per the new logic)
    await payload.delete({
      collection: 'books',
      id: bookId,
      overrideAccess: true,
    })

    return { success: true }
  } catch (error) {
    console.error('Error deleting book:', error)
    return { success: false, error: 'Failed to delete book' }
  }
}
