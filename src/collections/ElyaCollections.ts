import type {
  Access,
  CollectionBeforeChangeHook,
  CollectionConfig,
  Field,
} from "payload"

const ownRecords: Access = ({ req }) =>
  req.user?.collection === "users"
    ? { owner: { equals: req.user.id } }
    : false

const setOwner: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === "create" && req.user?.collection === "users") {
    return { ...data, owner: req.user.id }
  }
  return data
}

const ownerField: Field = {
  name: "owner",
  type: "relationship",
  relationTo: "users",
  required: true,
  index: true,
  admin: { position: "sidebar" },
  access: {
    create: () => false,
    update: () => false,
  },
}

const privateCollection = (
  slug: string,
  titleField: string,
  fields: Field[],
): CollectionConfig => ({
  slug,
  admin: {
    group: "Elya",
    useAsTitle: titleField,
  },
  access: {
    create: ({ req }) => req.user?.collection === "users",
    delete: ownRecords,
    read: ownRecords,
    update: ownRecords,
  },
  hooks: {
    beforeChange: [setOwner],
  },
  fields: [...fields, ownerField],
  versions: false,
})

export const JournalEntries = privateCollection("journal-entries", "title", [
  { name: "title", type: "text", required: true, maxLength: 120 },
  { name: "body", type: "textarea", required: true, maxLength: 5000 },
  { name: "mood", type: "number", min: 0, max: 4, defaultValue: 2 },
  { name: "entryDate", type: "date", required: true },
])

export const Tasks = privateCollection("tasks", "title", [
  { name: "title", type: "text", required: true, maxLength: 160 },
  { name: "done", type: "checkbox", defaultValue: false },
  {
    name: "category",
    type: "select",
    defaultValue: "personal",
    options: ["personal", "work", "home"],
  },
  { name: "dueDate", type: "date" },
])

export const Events = privateCollection("events", "title", [
  { name: "title", type: "text", required: true, maxLength: 160 },
  { name: "startsAt", type: "date", required: true },
  { name: "endsAt", type: "date" },
  {
    name: "color",
    type: "select",
    defaultValue: "blue",
    options: ["blue", "peach", "green", "pink"],
  },
])

export const Transactions = privateCollection("transactions", "label", [
  { name: "label", type: "text", required: true, maxLength: 120 },
  { name: "amount", type: "number", required: true, min: 0 },
  {
    name: "kind",
    type: "select",
    required: true,
    defaultValue: "expense",
    options: ["expense", "income", "saving"],
  },
  { name: "category", type: "text", defaultValue: "Other", maxLength: 60 },
  { name: "transactionDate", type: "date", required: true },
])

export const VaultNotes = privateCollection("vault-notes", "title", [
  { name: "title", type: "text", required: true, maxLength: 120 },
  { name: "content", type: "textarea", required: true, maxLength: 5000 },
  { name: "category", type: "text", defaultValue: "Important notes" },
])

export const Memories = privateCollection("memories", "caption", [
  { name: "caption", type: "text", required: true, maxLength: 180 },
  {
    name: "doodle",
    type: "select",
    defaultValue: "bee",
    options: ["bee", "butterfly", "cherries", "dolphins", "tulips", "whale"],
  },
  { name: "photo", type: "textarea" },
])
