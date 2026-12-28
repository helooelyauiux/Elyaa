"use server"

import config from "@payload-config"
import { getPayload } from "payload"
import { getCurrentUser } from "@/lib/app-auth"

export type RecordKind = "entry" | "event" | "transaction" | "task" | "vault" | "memory"
export type RecordValues = Record<string, string>

const collections = { entry: "journal-entries", event: "events", transaction: "transactions", task: "tasks", vault: "vault-notes", memory: "memories" } as const

// Dates typed in the app are Philippine dates and times.
const toDate = (date: string, time = "12:00") => {
  const value = new Date(`${date}T${time || "12:00"}:00+08:00`)
  return Number.isNaN(value.getTime()) ? null : value.toISOString()
}

export async function saveRecordAction(kind: RecordKind, id: string | null, values: RecordValues) {
  const user = await getCurrentUser()
  if (!user) return { ok: false as const, error: "Please sign in again." }
  const text = (key: string, max: number) => (values[key] ?? "").trim().slice(0, max)
  const fail = (error: string) => ({ ok: false as const, error })
  const date = text("date", 10)
  let data: Record<string, unknown>

  if (kind === "entry") {
    const entryDate = toDate(date)
    if (!text("title", 120) || !text("body", 5000) || !entryDate) return fail("Add a title, a date and some text.")
    data = { title: text("title", 120), body: text("body", 5000), entryDate }
  } else if (kind === "event") {
    const startsAt = toDate(date, text("time", 5))
    if (!text("title", 160) || !startsAt) return fail("Add a title and a date.")
    data = { title: text("title", 160), startsAt, color: ["blue", "peach", "green", "pink"].includes(values.color) ? values.color : "blue" }
  } else if (kind === "transaction") {
    const transactionDate = toDate(date)
    const amount = Number(values.amount)
    if (!text("label", 120) || !transactionDate || !Number.isFinite(amount) || amount <= 0) return fail("Add a description, an amount above 0 and a date.")
    data = { label: text("label", 120), amount, transactionDate, category: text("category", 60) || "Other", kind: ["expense", "income", "saving"].includes(values.type) ? values.type : "expense" }
  } else if (kind === "task") {
    if (!text("title", 160)) return fail("Add a title.")
    data = { title: text("title", 160), category: ["personal", "work", "home"].includes(values.category) ? values.category : "personal" }
  } else if (kind === "vault") {
    if (!text("title", 120) || !text("body", 5000)) return fail("Add a title and a note.")
    data = { title: text("title", 120), content: text("body", 5000), category: text("category", 60) || "Important notes" }
  } else if (kind === "memory") {
    const photo = values.photo ?? ""
    if (!text("title", 180)) return fail("Add a caption.")
    if (photo && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 900000)) return fail("Choose a smaller photo.")
    data = { caption: text("title", 180), photo }
  } else {
    return fail("Unknown item.")
  }

  try {
    const payload = await getPayload({ config })
    const options = { collection: collections[kind], user, overrideAccess: false, draft: false }
    const item = id
      ? await payload.update({ ...options, id, data } as any)
      : await payload.create({ ...options, data: { ...data, owner: user.id } } as any)
    return { ok: true as const, item: JSON.parse(JSON.stringify(item)) }
  } catch {
    return fail("That could not be saved.")
  }
}

export async function deleteRecordAction(kind: RecordKind, id: string) {
  const user = await getCurrentUser()
  if (!user || !id || !collections[kind]) return { ok: false as const, error: "Please sign in again." }
  try {
    const payload = await getPayload({ config })
    await payload.delete({ collection: collections[kind], id, user, overrideAccess: false })
    return { ok: true as const }
  } catch {
    return { ok: false as const, error: "That could not be deleted." }
  }
}
