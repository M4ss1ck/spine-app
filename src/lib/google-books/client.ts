import type {
  GoogleBooksSearchResponse,
  GoogleBooksVolume,
  BookSearchResult,
  BookDetails,
} from './types'

const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1/volumes'

/**
 * Extract ISBN from industry identifiers
 */
function extractIsbn(volume: GoogleBooksVolume): string | undefined {
  const identifiers = volume.volumeInfo.industryIdentifiers
  if (!identifiers) return undefined

  // Prefer ISBN_13 over ISBN_10
  const isbn13 = identifiers.find((id) => id.type === 'ISBN_13')
  if (isbn13) return isbn13.identifier

  const isbn10 = identifiers.find((id) => id.type === 'ISBN_10')
  if (isbn10) return isbn10.identifier

  return undefined
}

/**
 * Get the highest resolution image URL available
 */
function getHighResImageUrl(volume: GoogleBooksVolume): string | undefined {
  const imageLinks = volume.volumeInfo.imageLinks
  if (!imageLinks) return undefined

  // Try to get the highest resolution available
  // Also convert http to https and remove zoom parameter for higher quality
  const url =
    imageLinks.extraLarge ||
    imageLinks.large ||
    imageLinks.medium ||
    imageLinks.small ||
    imageLinks.thumbnail ||
    imageLinks.smallThumbnail

  if (!url) return undefined

  // Convert to https and request higher zoom
  return url.replace('http://', 'https://').replace('&edge=curl', '').replace('zoom=1', 'zoom=2')
}

/**
 * Convert Google Books volume to simplified BookSearchResult
 */
function volumeToSearchResult(volume: GoogleBooksVolume): BookSearchResult {
  return {
    googleBooksId: volume.id,
    title: volume.volumeInfo.title,
    authors: volume.volumeInfo.authors || [],
    description: volume.volumeInfo.description,
    isbn: extractIsbn(volume),
    pageCount: volume.volumeInfo.pageCount,
    thumbnailUrl: volume.volumeInfo.imageLinks?.thumbnail?.replace('http://', 'https://'),
    highResImageUrl: getHighResImageUrl(volume),
  }
}

/**
 * Search Google Books API
 * @param query - Search query (title, author, ISBN, etc.)
 * @param maxResults - Maximum number of results (default: 10, max: 40)
 */
export async function searchGoogleBooks(
  query: string,
  maxResults: number = 10,
): Promise<BookSearchResult[]> {
  if (!query.trim()) {
    return []
  }

  const params = new URLSearchParams({
    q: query,
    maxResults: Math.min(maxResults, 40).toString(),
    printType: 'books',
    orderBy: 'relevance',
  })

  // Add API key if available
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY
  if (apiKey) {
    params.append('key', apiKey)
  }

  const response = await fetch(`${GOOGLE_BOOKS_API_BASE}?${params}`)

  if (!response.ok) {
    throw new Error(`Google Books API error: ${response.status} ${response.statusText}`)
  }

  const data: GoogleBooksSearchResponse = await response.json()

  if (!data.items || data.items.length === 0) {
    return []
  }

  return data.items.map(volumeToSearchResult)
}

/**
 * Fetch detailed book information by Google Books volume ID
 */
export async function fetchBookDetails(volumeId: string): Promise<BookDetails> {
  const params = new URLSearchParams()

  const apiKey = process.env.GOOGLE_BOOKS_API_KEY
  if (apiKey) {
    params.append('key', apiKey)
  }

  const url = params.toString()
    ? `${GOOGLE_BOOKS_API_BASE}/${volumeId}?${params}`
    : `${GOOGLE_BOOKS_API_BASE}/${volumeId}`

  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Google Books API error: ${response.status} ${response.statusText}`)
  }

  const volume: GoogleBooksVolume = await response.json()

  return {
    ...volumeToSearchResult(volume),
    publisher: volume.volumeInfo.publisher,
    publishedDate: volume.volumeInfo.publishedDate,
    categories: volume.volumeInfo.categories,
  }
}

/**
 * Search by ISBN specifically
 */
export async function searchByIsbn(isbn: string): Promise<BookSearchResult | null> {
  const results = await searchGoogleBooks(`isbn:${isbn}`, 1)
  return results[0] || null
}
