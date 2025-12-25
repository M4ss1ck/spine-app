import type { CollectionConfig } from 'payload'

export const Books: CollectionConfig = {
  slug: 'books',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'authors', 'series', 'volumeNumber'],
  },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => req.user?.roles?.includes('admin') ?? false,
    delete: ({ req }) => req.user?.roles?.includes('admin') ?? false,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'authors',
      type: 'array',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'isbn',
      type: 'text',
      index: true,
    },
    {
      name: 'cover',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'series',
      type: 'relationship',
      relationTo: 'series',
      admin: {
        description: 'The series this book belongs to',
      },
    },
    {
      name: 'volumeNumber',
      type: 'number',
      admin: {
        description: 'Volume/book number within the series',
      },
    },
    // Legacy fields - kept for backwards compatibility
    {
      name: 'seriesName',
      type: 'text',
      admin: {
        description: 'Legacy: Use series relationship instead',
        condition: (data) => Boolean(data?.seriesName),
      },
    },
    {
      name: 'seriesIndex',
      type: 'number',
      admin: {
        description: 'Legacy: Use volumeNumber instead',
        condition: (data) => typeof data?.seriesIndex === 'number',
      },
    },
    {
      name: 'pageCount',
      type: 'number',
    },
    {
      name: 'googleBooksId',
      type: 'text',
      index: true,
    },
  ],
}
