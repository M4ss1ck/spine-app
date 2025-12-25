import type { CollectionConfig, Access } from 'payload'

const isOwner: Access = ({ req: { user } }) => {
  if (!user) return false
  return { user: { equals: user.id } }
}

export const ReadProgress: CollectionConfig = {
  slug: 'read-progress',
  admin: {
    useAsTitle: 'status',
  },
  access: {
    read: isOwner,
    create: ({ req }) => Boolean(req.user),
    update: isOwner,
    delete: isOwner,
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'book',
      type: 'relationship',
      relationTo: 'books',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'tbr',
      options: [
        { label: 'To Be Read', value: 'tbr' },
        { label: 'Reading', value: 'reading' },
        { label: 'Completed', value: 'completed' },
        { label: 'Did Not Finish', value: 'dnf' },
      ],
    },
    {
      name: 'currentPage',
      type: 'number',
      defaultValue: 0,
    },
  ],
}
