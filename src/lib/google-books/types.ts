/**
 * Google Books API response types
 * @see https://developers.google.com/books/docs/v1/reference/volumes
 */

export interface GoogleBooksSearchResponse {
  kind: string
  totalItems: number
  items?: GoogleBooksVolume[]
}

export interface GoogleBooksVolume {
  kind: string
  id: string
  etag: string
  selfLink: string
  volumeInfo: VolumeInfo
  saleInfo?: SaleInfo
  accessInfo?: AccessInfo
}

export interface VolumeInfo {
  title: string
  subtitle?: string
  authors?: string[]
  publisher?: string
  publishedDate?: string
  description?: string
  industryIdentifiers?: IndustryIdentifier[]
  pageCount?: number
  categories?: string[]
  averageRating?: number
  ratingsCount?: number
  maturityRating?: string
  imageLinks?: ImageLinks
  language?: string
  previewLink?: string
  infoLink?: string
}

export interface IndustryIdentifier {
  type: 'ISBN_10' | 'ISBN_13' | 'OTHER'
  identifier: string
}

export interface ImageLinks {
  smallThumbnail?: string
  thumbnail?: string
  small?: string
  medium?: string
  large?: string
  extraLarge?: string
}

export interface SaleInfo {
  country: string
  saleability: string
  isEbook: boolean
}

export interface AccessInfo {
  country: string
  viewability: string
  embeddable: boolean
  publicDomain: boolean
}

// Simplified types for our app
export interface BookSearchResult {
  googleBooksId: string
  title: string
  authors: string[]
  description?: string
  isbn?: string
  pageCount?: number
  thumbnailUrl?: string
  highResImageUrl?: string
}

export interface BookDetails extends BookSearchResult {
  publisher?: string
  publishedDate?: string
  categories?: string[]
}
