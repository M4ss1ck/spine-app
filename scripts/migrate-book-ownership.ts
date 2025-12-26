/**
 * Migration script to set createdBy field for existing books
 *
 * This script finds all books without a createdBy field and sets it
 * based on the user from the associated read-progress entry.
 *
 * Run this with: node --loader ts-node/esm scripts/migrate-book-ownership.ts
 */

import { getPayload } from 'payload'
import config from '../src/payload.config'

async function migrateBookOwnership() {
  const payload = await getPayload({ config })

  console.log('Starting book ownership migration...')

  // Find all books without createdBy
  const booksWithoutOwner = await payload.find({
    collection: 'books',
    where: {
      createdBy: {
        exists: false,
      },
    },
    limit: 1000,
  })

  console.log(`Found ${booksWithoutOwner.docs.length} books without owner`)

  let updated = 0
  let failed = 0

  for (const book of booksWithoutOwner.docs) {
    try {
      // Find the read-progress entry for this book
      const progress = await payload.find({
        collection: 'read-progress',
        where: {
          book: {
            equals: book.id,
          },
        },
        limit: 1,
      })

      if (progress.docs.length > 0) {
        const userId =
          typeof progress.docs[0].user === 'object'
            ? progress.docs[0].user.id
            : progress.docs[0].user

        // Update the book with the owner
        await payload.update({
          collection: 'books',
          id: book.id,
          data: {
            createdBy: userId,
          },
        })

        updated++
        console.log(`✓ Updated book "${book.title}" (ID: ${book.id})`)
      } else {
        console.warn(`⚠ No progress entry found for book "${book.title}" (ID: ${book.id})`)
        failed++
      }
    } catch (error) {
      console.error(`✗ Failed to update book "${book.title}" (ID: ${book.id}):`, error)
      failed++
    }
  }

  console.log('\nMigration complete!')
  console.log(`✓ Updated: ${updated}`)
  console.log(`✗ Failed: ${failed}`)

  process.exit(0)
}

migrateBookOwnership().catch((error) => {
  console.error('Migration failed:', error)
  process.exit(1)
})
