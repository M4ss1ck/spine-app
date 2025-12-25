'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { cookies } from 'next/headers'
import {
  searchGoogleBooks,
  fetchBookDetails,
  downloadCoverImage,
  generateCoverFilename,
  type BookSearchResult,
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
}

export interface SaveBookResult {
  success: boolean
  bookId?: number
  progressId?: number
  error?: string
}

/**
 * Save a book from Google Books to the database
 * Downloads the cover image and creates initial reading progress
 */
export async function saveBook(
  googleBooksId: string,
  options: SaveBookOptions = {},
): Promise<SaveBookResult> {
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
    // Check if book already exists
    const existingBooks = await payload.find({
      collection: 'books',
      where: { googleBooksId: { equals: googleBooksId } },
      limit: 1,
    })

    let bookId: number

    if (existingBooks.docs.length > 0) {
      // Book already exists, use existing ID
      bookId = existingBooks.docs[0].id
    } else {
      // Fetch book details from Google Books
      const bookDetails = await fetchBookDetails(googleBooksId)

      let coverId: number | undefined

      // Download and upload cover image if available
      if (bookDetails.highResImageUrl) {
        try {
          const imageBuffer = await downloadCoverImage(bookDetails.highResImageUrl)
          const filename = generateCoverFilename(bookDetails.title, googleBooksId)

          const uploadedMedia = await payload.create({
            collection: 'media',
            data: {
              alt: `Cover of ${bookDetails.title}`,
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

      // Create the book
      const newBook = await payload.create({
        collection: 'books',
        data: {
          title: bookDetails.title,
          authors: bookDetails.authors.map((name) => ({ name })),
          description: bookDetails.description,
          isbn: bookDetails.isbn,
          cover: coverId,
          pageCount: bookDetails.pageCount,
          googleBooksId: bookDetails.googleBooksId,
          series: seriesId,
          volumeNumber: options.volumeNumber,
        },
      })

      bookId = newBook.id
    }

    // Check if user already has progress for this book
    const existingProgress = await payload.find({
      collection: 'read-progress',
      where: {
        and: [{ user: { equals: user.id } }, { book: { equals: bookId } }],
      },
      limit: 1,
    })

    if (existingProgress.docs.length > 0) {
      return {
        success: true,
        bookId,
        progressId: existingProgress.docs[0].id,
      }
    }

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
