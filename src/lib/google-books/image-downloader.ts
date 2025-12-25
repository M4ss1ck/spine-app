/**
 * Download book cover image from Google Books
 * Returns a buffer that can be uploaded to Payload Media collection
 */
export async function downloadCoverImage(imageUrl: string): Promise<Buffer> {
  const response = await fetch(imageUrl)

  if (!response.ok) {
    throw new Error(`Failed to download image: ${response.status} ${response.statusText}`)
  }

  const arrayBuffer = await response.arrayBuffer()
  return Buffer.from(arrayBuffer)
}

/**
 * Get the content type from a URL or response
 */
export async function getImageContentType(imageUrl: string): Promise<string> {
  try {
    const response = await fetch(imageUrl, { method: 'HEAD' })
    const contentType = response.headers.get('content-type')
    return contentType || 'image/jpeg' // Default to jpeg for Google Books images
  } catch {
    return 'image/jpeg'
  }
}

/**
 * Extract filename from URL or generate one
 */
export function generateCoverFilename(title: string, googleBooksId: string): string {
  // Create a safe filename from the title
  const safeTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)

  return `${safeTitle}-${googleBooksId}.jpg`
}
