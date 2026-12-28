import type { Access, CollectionConfig } from "payload"

const isSelf: Access = ({ req }) =>
  req.user?.collection === "users" ? { id: { equals: req.user.id } } : false

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    useSessions: false,
  },
  admin: {
    hidden: true,
    useAsTitle: "name",
  },
  access: {
    create: () => true,
    delete: isSelf,
    read: isSelf,
    update: isSelf,
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
      maxLength: 60,
    },
  ],
  versions: false,
}
